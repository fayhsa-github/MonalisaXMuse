// MONALISA frontend — vanilla JS (tanpa CDN, tanpa build step)
// v1.38 — SATU sumber nomor versi aplikasi, ditampilkan di halaman
// login (keputusan Fayhsa 13 Des 2026). Naikkan HANYA di sini tiap
// rilis; teks lain di halaman login tidak memuat detail internal.
const APP_VERSION = 'v2.30';
/* v2.11 — bersihkan overlay/gerbang ASING (markup versi lama
   dari campuran cache/tab/instance lama) begitu app.js jalan,
   sebelum apa pun: dulu boot belum login tidak pernah membuang
   elemen #loadingOverlay yang sudah ada di markup lama, jadi
   index/CSS lama + app.js baru bisa stuck di layar biru
   "Memuat aplikasi..." tanpa versi dan tidak pernah sampai
   form login. Overlay sah hanya lahir sesudah Masuk eksplisit
   (kelas overlay-sesudah-login-v211, dibuat di bawah); yang
   sudah ada saat boot pasti asing dan dibuang. Gerbang form
   lama .anim-masuk-siap ikut dilepas supaya form login
   tampil beranimasi. Penjaga <head> index.html v2.11 menjaga
   jalur yang sama sebelum app.js termuat. */
function bersihkanOverlayAsingV211() {
  try {
    const ov = document.getElementById('loadingOverlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    const login = document.getElementById('loginView');
    if (login && login.classList && login.classList.contains('anim-masuk-siap')) {
      login.classList.remove('anim-masuk-siap');
      login.classList.add('anim-masuk-jalan');
    }
  } catch (e) { /* penjaga head + CSS tetap menjaga */ }
}
bersihkanOverlayAsingV211();
function tandaiMasukEksplisitV211(sah) {
  try { window.__monalisaMasukEksplisitV211 = !!sah; } catch (e) {}
}
/* v1.88 — Mode gelap/terang. Pilihan tersimpan per perangkat/browser
   (localStorage 'monalisa-tema'); belum pernah memilih = ikut
   preferensi sistem, termasuk bila sistem berubah selagi aplikasi
   terbuka. Tema awal dipasang script kecil di <head> index.html
   sebelum CSS, jadi tidak ada kedip salah tema. Murni tampilan:
   tidak menyentuh data, peran, atau sesi. */
const TEMA_KUNCI_V188 = 'monalisa-tema';
function temaAktif() {
  return document.documentElement.dataset.tema === 'gelap' ? 'gelap' : 'terang';
}
function temaPilihanTersimpan() {
  try {
    const t = localStorage.getItem(TEMA_KUNCI_V188);
    return t === 'gelap' || t === 'terang' ? t : null;
  } catch (e) { return null; }
}
function sinkronTombolTema() {
  const gelap = temaAktif() === 'gelap';
  document.querySelectorAll('[data-tema-toggle]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(gelap));
    btn.setAttribute('aria-label', gelap ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    btn.title = gelap ? 'Mode terang' : 'Mode gelap';
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', gelap ? '#0A1424' : '#0B1F3A');
}
function terapkanTema(tema, simpan, diam) {
  const t = tema === 'gelap' ? 'gelap' : 'terang';
  const berubah = temaAktif() !== t;
  if (berubah && !diam
      && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    document.documentElement.classList.add('tema-beralih');
    setTimeout(() => document.documentElement.classList.remove('tema-beralih'), 280);
  }
  document.documentElement.dataset.tema = t;
  document.documentElement.style.colorScheme = t === 'gelap' ? 'dark' : 'light';
  if (simpan) { try { localStorage.setItem(TEMA_KUNCI_V188, t); } catch (e) { /* tema tetap berlaku sesi ini */ } }
  sinkronTombolTema();
  perbaruiWarnaGrafikTema();
}
function toggleTema() {
  terapkanTema(temaAktif() === 'gelap' ? 'terang' : 'gelap', true);
  // v2.15 — ikon toggle berputar sekali saat diklik (preview
  // variatif); sinar/bulan sesudahnya beranimasi lewat CSS.
  try {
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      document.querySelectorAll('.auth-v8 [data-tema-toggle]').forEach(btn => {
        btn.classList.remove('berputar'); void btn.offsetWidth; btn.classList.add('berputar');
        setTimeout(() => btn.classList.remove('berputar'), 650);
      });
    }
  } catch (e) { /* murni tampilan */ }
}
/* Grafik Chart.js yang sudah tergambar: warna teks/grid/batang navy
   disesuaikan di tempat (tanpa memuat ulang halaman/data). */
function perbaruiWarnaGrafikTema() {
  if (typeof Chart === 'undefined') return;
  const gelap = temaAktif() === 'gelap';
  Chart.defaults.color = gelap ? '#9FB0C6' : '#64748D';
  let daftarGrafik = [];
  try { daftarGrafik = MON_CHARTS || []; } catch (e) { return; }
  const grid = gelap ? '#243A5C' : '#E3E8EE';
  daftarGrafik.forEach(ch => {
    try {
      const skala = ch.options && ch.options.scales;
      if (skala) Object.values(skala).forEach(sc => {
        if (sc.grid) sc.grid.color = grid;
        if (sc.ticks) sc.ticks.color = gelap ? '#9FB0C6' : '#64748D';
      });
      const legenda = ch.options && ch.options.plugins && ch.options.plugins.legend;
      if (legenda && legenda.labels) legenda.labels.color = gelap ? '#C9D6E8' : '#64748D';
      const ds = ch.data && ch.data.datasets && ch.data.datasets[0];
      if (ds && ch.canvas && ch.canvas.id === 'chPK') ds.backgroundColor = gelap ? '#7FA8D9' : '#0B1F3A';
      if (ds && ch.canvas && ch.canvas.id === 'chDonat') ds.borderColor = gelap ? '#12233C' : '#fff';
      ch.update('none');
    } catch (e) { /* grafik lama sudah dibuang */ }
  });
}
if (window.matchMedia) {
  const mqTema = matchMedia('(prefers-color-scheme: dark)');
  const ikutSistem = (e) => { if (!temaPilihanTersimpan()) terapkanTema(e.matches ? 'gelap' : 'terang', false); };
  if (mqTema.addEventListener) mqTema.addEventListener('change', ikutSistem);
}
sinkronTombolTema();

// v1.46 — identitas instansi (Multi-Bapas) dari config server
// (window.INSTANSI, disajikan sebelum app.js; pola hari-libur-skb).
// Semua teks/kop/footer/wilayah/peta membaca dari sini — tidak ada
// nama Bapas tertanam di berkas ini. Cadangan generik hanya bila
// config gagal dimuat, supaya aplikasi tetap jalan.
const INST = window.INSTANSI || {
  nama: 'Bapas', nama_panjang: 'Balai Pemasyarakatan', nama_singkat: 'Bapas',
  kota: '', provinsi: '', alamat_surat_tugas: '', kode_surat: '',
  logo: null, geojson_kecamatan: null, geojson_kelurahan: null,
  peta_pusat: null, kecamatan: [],
};
function instKecContoh() { return (INST.kecamatan[0] || {}).nama || INST.kota || 'kecamatan setempat'; }
let ME = null, REFS = {}, KLIEN = [], PKLIST = [];
// v2.07 — token urutan auth: naik tiap login/ganti password/
// logout/sesi berakhir, supaya cek sesi boot yang lambat tidak
// menimpa hasil login manual (atau sebaliknya) sesudahnya.
let AUTH_SEQ_V207 = 0;
// v2.10 — penanda perangkat "sesi mungkin masih aktif": dipasang
// sesudah login/ganti password/boot sesi aktif, dihapus saat
// logout/sesi berakhir. Script <head> index.html membacanya
// sebelum cat pertama: hanya bila ada, form login disembunyikan
// sesaat selagi cek sesi (refresh sesi aktif tanpa kedip form);
// tanpa penanda form tampil beranimasi langsung, tanpa loading
// awal dalam bentuk apa pun. Bukan data sesi — hanya penanda
// tampilan; kebenaran sesi tetap cek /api/me di server.
const SESI_PENANDA_V210 = 'monalisa-sesi';
function tandaiSesiMungkinAktifV210(aktif) {
  try {
    if (aktif) localStorage.setItem(SESI_PENANDA_V210, '1');
    else localStorage.removeItem(SESI_PENANDA_V210);
  } catch (e) { /* penanda gagal: form tampil langsung, aman */ }
  if (!aktif) {
    try { document.documentElement.classList.remove('sesi-mungkin-aktif'); } catch (e) {}
  }
}
function lepasSembunyiLoginV210() {
  try { document.documentElement.classList.remove('sesi-mungkin-aktif'); } catch (e) {}
}
// v1.71 — Mode Simulasi: flag dari server (pub//api/me), hanya ON
// bila server start MONALISA_MODE_SIMULASI=1.
function modeSimulasi() { return !!(ME && ME.mode_simulasi); }
let ALASAN_PENCABUTAN = [];
const DEFAULT_ALASAN_PENCABUTAN = [
  'Menimbulkan keresahan di masyarakat',
  'Tidak wajib lapor 3x berturut-turut',
  'Tidak melaporkan perubahan alamat',
  'Tidak mengikuti/mematuhi program pembimbingan',
  'Klien pelimpahan tidak hadir/tidak teregistrasi 30 hari',
];
let JENIS_LITMAS = []; // ref form dari /api/ref-form/jenis_litmas {kode,nama,hari_kerja,tahap,kategori}
let CUR_KLIEN = null, CUR_TAB = 'ringkasan', CUR_VIEW = 'dashboard';
let NAV_SEQ = 0; // v1.20.3
// v1.53 — posisi scroll navigasi (keluhan Fayhsa: klik menu berikutnya
// posisi scroll masih di menu sebelumnya). Akar masalahnya: CSS
// html{scroll-behavior:smooth} membuat window.scrollTo(0,0) lama
// beranimasi dan kalah oleh render async/perubahan tinggi konten.
// Kini show() memakai pengelola scroll: menu baru scroll ke atas
// seketika (instant, menimpa smooth), dan kembali dari detail ke
// daftar memulihkan posisi scroll daftar itu. Berlaku semua show(),
// bukan hanya klik sidebar.
// v1.78 — klik menu navigasi SELALU mulai dari paling atas, termasuk
// menu yang pernah dibuka sebelumnya dan menu yang sedang aktif
// (keluhan Fayhsa 16 Des 2026). Akar masalahnya: tumpukan v1.53
// memulihkan posisi lama untuk SEMUA show() ke layar yang pernah
// dilewati, jadi klik menu Beranda/Klien/dst. yang kedua mendarat di
// posisi scroll lama menu itu, bukan di atas. Kini dibedakan tiga
// jenis navigasi di show(): (1) klik menu (opts.menu dari sidebar)
// dan navigasi maju baru apa pun (kartu drill-down, tombol ke menu
// lain, buka detail) = paling atas; (2) tombol "← Kembali" dalam
// aplikasi (opts.kembali) = posisi daftar pulih seperti v1.53;
// (3) Back/Forward browser (opts.dariHistory) = posisi entri history
// pulih seperti v1.59. Modal/tab dalam halaman tidak mengganti
// halaman, jadi tidak ikut scroll halaman.
let NAV_STACK = []; // [{key, scrollY}] tumpukan layar yang dilewati
let NAV_KEY_KINI = null;
// v1.59 — riwayat browser: tiap pindah menu/detail masuk history
// (pushState + hash), Back/Forward browser kembali ke halaman
// aplikasi sebelumnya termasuk scroll daftar, tanpa keluar
// aplikasi. Scroll dikelola sendiri (manual) supaya aturan v1.53
// tetap: menu baru ke atas, balik ke daftar posisi pulih.
let NAV_DARI_HISTORY = false;
function navArgSimpan(arg) {
  if (arg === null || arg === undefined) return null;
  if (typeof arg === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(arg)) {
      if (k === 'fresh') continue; // kembali ke wizard tidak mengosongkan isian
      if (['string', 'number', 'boolean'].includes(typeof v)) o[k] = v;
    }
    return Object.keys(o).length ? o : null;
  }
  return arg;
}
function navHash(view, arg) {
  const a = navArgSimpan(arg);
  return '#/' + view + (a !== null && typeof a !== 'object' ? '/' + encodeURIComponent(a) : '');
}
function navCatatHistory(view, arg, keyBaru) {
  try {
    if (!window.history || !history.pushState) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const kini = history.state;
    if (kini && kini.monalisa && kini.key === keyBaru) return;
    // Simpan scroll halaman yang ditinggalkan pada entrinya, supaya
    // Back memulihkan posisi daftar persis seperti v1.53.
    if (kini && kini.monalisa) {
      history.replaceState({ ...kini, scrollY: window.scrollY || 0 }, '', location.href);
    }
    const entri = { monalisa: true, view, arg: navArgSimpan(arg), key: keyBaru, scrollY: 0 };
    if (!kini || !kini.monalisa) history.replaceState(entri, '', navHash(view, arg));
    else history.pushState(entri, '', navHash(view, arg));
  } catch (e) { /* history tidak tersedia: navigasi aplikasi tetap jalan */ }
}
window.addEventListener('popstate', async (ev) => {
  const st = ev && ev.state;
  if (!st || !st.monalisa || !st.view) return;
  // v1.59 — cek session dulu: Back sesudah logout/timeout tidak
  // menampilkan data; selama session aktif Back tidak minta login.
  if (!ME) { sesiBerakhirKeLogin(); return; }
  try { await api('/api/me'); } catch (e) { return; }
  NAV_DARI_HISTORY = true;
  show(st.view, st.arg === null ? undefined : st.arg, { dariHistory: true, scrollY: st.scrollY || 0 })
    .finally(() => { NAV_DARI_HISTORY = false; });
});
function navKey(view, arg) {
  const a = (arg === null || arg === undefined || typeof arg === 'object') ? '' : String(arg);
  return view + '|' + a;
}
function scrollKeAtasInstant() {
  try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
  if (document.documentElement) document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
  // v1.78 — kontainer konten utama ikut di-nol-kan bila suatu saat
  // ia yang menjadi penggulir (kini window yang menggulir; .app-main
  // tidak overflow). Sidebar (.side-nav) sengaja tidak disentuh.
  const utama = document.querySelector('.app-main');
  if (utama) utama.scrollTop = 0;
  const isi = document.querySelector('.app-main main');
  if (isi) isi.scrollTop = 0;
}
function pulihkanScrollDaftar(y, seq) {
  if (!y) { scrollKeAtasInstant(); return; }
  let sudahGerak = false;
  const tandai = () => { sudahGerak = true; };
  window.addEventListener('wheel', tandai, { once: true, passive: true });
  window.addEventListener('touchmove', tandai, { once: true, passive: true });
  const coba = () => {
    if (seq !== NAV_SEQ || sudahGerak) return;
    try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); }
  };
  requestAnimationFrame(coba);
  // Render daftar async di HP bisa melewati 400ms: ulangi berkala
  // sampai posisi tercapai (konten cukup tinggi), pengguna bergerak
  // sendiri, navigasi berganti, atau batas 3000ms lewat.
  const mulai = Date.now();
  const ulang = setInterval(() => {
    if (seq !== NAV_SEQ || sudahGerak || Date.now() - mulai > 3000
      || Math.abs((window.scrollY || 0) - y) <= 2) { clearInterval(ulang); return; }
    coba();
  }, 100);
  setTimeout(coba, 120);
  setTimeout(coba, 400);
}
// NAV_SEQ = token navigasi: tiap show() menaikkan nilainya; render async yang dimulai sebelum navigasi terbaru dianggap basi dan tidak boleh menimpa tampilan.
// v1.51 — checklist verifikasi dokumen dihapus dari UI/alur;
// data checklist lama hanya tampil sebagai riwayat bila sudah ada.
const TAHAP_LABEL = { PRA_AJUDIKASI: 'Pra-Ajudikasi', AJUDIKASI: 'Ajudikasi', PASCA_AJUDIKASI: 'Pasca-Ajudikasi' };
// v1.22 — jenis dasar hukum registrasi klien aktif (§3.7).
const DASAR_HUKUM_JENIS = ['SK_REINTEGRASI', 'PENETAPAN_HAKIM', 'PUTUSAN_HAKIM', 'SK_PB', 'LAINNYA'];
const DASAR_HUKUM_JENIS_LABEL = { SK_REINTEGRASI: 'SK Reintegrasi (PB/CB/CMB/Asimilasi)', PENETAPAN_HAKIM: 'Penetapan Hakim', PUTUSAN_HAKIM: 'Putusan Hakim', SK_PB: 'SK PB', LAINNYA: 'Lainnya' };
const DEFAULT_JENIS_LITMAS = [
  { kode: 'DIVERSI', nama: 'Litmas Diversi', hari_kerja: 3, tahap: 'PRA_AJUDIKASI', kategori: 'Anak' },
  { kode: 'SIDANG', nama: 'Litmas Sidang Pengadilan', hari_kerja: 3, tahap: 'AJUDIKASI', kategori: 'Anak' },
  { kode: 'ANAK_DIBAWAH_12', nama: 'Litmas Anak di Bawah 12 Tahun', hari_kerja: 3, tahap: 'PRA_AJUDIKASI', kategori: 'Anak' },
  { kode: 'PERAWATAN_LPAS', nama: 'Litmas Perawatan di LPAS', hari_kerja: 3, tahap: 'PASCA_AJUDIKASI', kategori: 'Anak' },
  { kode: 'PEMBINAAN_LPKA', nama: 'Litmas Pembinaan di LPKA', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Anak' },
  { kode: 'SAKSI_KORBAN', nama: 'Litmas Saksi/Korban', hari_kerja: 7, tahap: 'AJUDIKASI', kategori: 'Anak' },
  { kode: 'ASIMILASI', nama: 'Litmas Asimilasi', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'PB', nama: 'Litmas PB', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'CB', nama: 'Litmas CB', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'CMB', nama: 'Litmas CMB', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'MUTASI', nama: 'Litmas Mutasi/Pindah', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'PEMBIMBINGAN_AWAL', nama: 'Litmas Pembimbingan Tahap Awal', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'PRA_PENUNTUTAN', nama: 'Litmas Pra Penuntutan', hari_kerja: 7, tahap: 'PRA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'PENGAWASAN', nama: 'Litmas Pidana Pengawasan', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'KERJA_SOSIAL', nama: 'Litmas Pidana Kerja Sosial', hari_kerja: 7, tahap: 'PASCA_AJUDIKASI', kategori: 'Dewasa' },
  { kode: 'ANTAR_BAPAS', nama: 'Litmas Antar-Bapas', hari_kerja: 3, tahap: 'PRA_AJUDIKASI', kategori: 'Umum' },
];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// v2.25 — nomor HP paste dari WhatsApp dll langsung format
// kanonis 62xxxxxxxxxx (digit saja, awalan 62, digit
// berikutnya 8, total 10-15 digit). Cermin persis
// normalisasiNoTelp server (lib/fonnte.js): +62 812-3456-7890,
// 62812..., 0812 3456 7890, (+62) 812..., +62 (812)...,
// wa.me/62812... termasuk https://wa.me/... dengan query,
// spasi/titik/strip/kurung, 62 tanpa +, 0 di depan. Nomor
// tidak valid (mis. 021...) dikembalikan null dan isian
// dibiarkan apa adanya — tidak dikarang.
function normalisasiNoTelpV225(input) {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;
  const waMe = s.match(/^(?:https?:\/\/)?(?:www\.)?wa\.me\/(.+)$/i);
  if (waMe) {
    s = waMe[1].split(/[?&#/]/)[0].trim();
    try { s = decodeURIComponent(s); } catch (e) { /* biarkan apa adanya */ }
  }
  s = s.replace(/[\s.\-()]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^\d+$/.test(s)) return null;
  if (s.startsWith('0')) s = '62' + s.slice(1);
  if (!/^628\d{7,12}$/.test(s)) return null;
  if (s.length < 10 || s.length > 15) return null;
  return s;
}
// v2.25 — SATU handler delegasi global untuk semua isian
// bertanda data-no-hp (Profil Saya, Perbarui Nomor HP klien,
// pengingat wajib lapor, Admin Fonnte, Manajemen User, Wizard
// Registrasi, form penjamin, Data Perlu Perbaikan, kontak
// anggota kelompok): paste/input/blur langsung merapikan ke
// kanonis bila utuh nomor valid; selain itu dibiarkan.
function tanganiInputNoHpV225(e) {
  const el = e && e.target;
  if (!el || el.tagName !== 'INPUT' || !el.hasAttribute
      || !el.hasAttribute('data-no-hp') || el.disabled || el.readOnly) return;
  if (e.type === 'paste') {
    const teks = e.clipboardData && e.clipboardData.getData
      ? e.clipboardData.getData('text') : '';
    if (!teks) return;
    const awal = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
    const akhir = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
    const calon = el.value.slice(0, awal) + teks + el.value.slice(akhir);
    const norm = normalisasiNoTelpV225(calon) || normalisasiNoTelpV225(teks);
    if (!norm) return; // bukan nomor valid utuh: paste biasa
    e.preventDefault();
    el.value = norm;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const norm = normalisasiNoTelpV225(el.value);
  if (norm && el.value !== norm) el.value = norm;
}
document.addEventListener('paste', tanganiInputNoHpV225);
document.addEventListener('input', tanganiInputNoHpV225);
document.addEventListener('blur', tanganiInputNoHpV225, true);
// v1.55 — umur otomatis dari tanggal lahir (kolom Usia CSV adalah
// turunan, tidak diketik/disimpan). Kategori Anak/Dewasa mengikuti
// umur bila tanggal lahir diisi (tetap bisa dikoreksi petugas).
function umurDariTglLahir(tgl, acuan) {
  if (!tgl) return null;
  const lahir = new Date(String(tgl).slice(0, 10) + 'T00:00:00');
  const kini = acuan ? new Date(String(acuan).slice(0, 10) + 'T00:00:00') : new Date();
  if (isNaN(lahir) || isNaN(kini) || lahir > kini) return null;
  let umur = kini.getFullYear() - lahir.getFullYear();
  const m = kini.getMonth() - lahir.getMonth();
  if (m < 0 || (m === 0 && kini.getDate() < lahir.getDate())) umur--;
  return umur;
}
function umurLabel(tgl) {
  const u = umurDariTglLahir(tgl);
  return u === null ? '-' : u + ' tahun';
}
function perbaruiUmurOtomatis(idLahir, idInfo, idKategori) {
  const lahir = document.getElementById(idLahir);
  const info = document.getElementById(idInfo);
  if (!lahir) return;
  const u = umurDariTglLahir(lahir.value);
  if (info) info.textContent = u === null
    ? 'Umur terisi otomatis dari tanggal lahir.'
    : 'Umur: ' + u + ' tahun (otomatis dari tanggal lahir).';
  if (idKategori && u !== null) {
    const kat = document.getElementById(idKategori);
    if (kat) kat.value = u < 18 ? 'Anak' : 'Dewasa';
  }
}
const fmtTgl = d => { if (!d) return '-'; const t = new Date(d + (d.length === 10 ? 'T00:00:00' : '')); return isNaN(t) ? esc(d) : t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const daysUntil = d => { if (!d) return null; return Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000); };
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avClass = n => 'av-' + (Array.from(n || '?').reduce((a, c) => a + c.charCodeAt(0), 0) % 6);
// v1.59 — foto klien tampil sebagai avatar; belum ada foto = inisial.
function avatarKlienHTML(k, ukuran = 'sm') {
  const url = k && (k.foto_url || (k.foto && k.foto.url));
  if (url) return `<img class="avatar ${ukuran} avatar-foto" src="${esc(url)}" alt="Foto ${esc(k.nama || 'klien')}" loading="lazy">`;
  return `<div class="avatar ${ukuran} ${avClass(k && k.nama)}">${initials(k && k.nama)}</div>`;
}
// v2.24 — foto klien ikut dicetak (Fayhsa 20 Des 2026 00:35
// WIB): blok foto kop/identitas dokumen cetak laporan klien.
// Ada foto = foto proporsional; belum ada = placeholder inisial
// sopan + "Belum ada foto", foto tidak dikarang, nama file
// mentah tidak tampil. Cetak selalu terang (CSS print).
function fotoKlienCetakHTML(k) {
  const url = k && (k.foto_url || (k.foto && k.foto.url));
  return `<div class="print-foto-klien">${url
    ? `<img src="${esc(url)}" alt="Foto ${esc(k.nama || 'klien')}">`
    : `<div class="print-foto-placeholder" role="img" aria-label="Belum ada foto klien"><span>${esc(initials(k && k.nama))}</span></div>`}
    <div class="print-foto-caption">${url ? 'Foto klien' : 'Belum ada foto'}</div></div>`;
}
// v1.64 — foto profil user login tampil di badge topbar + sidebar +
// Profil Saya; belum ada foto = avatar inisial seperti sebelumnya.
function avatarSayaHTML(ukuran = 'sm') {
  if (ME && ME.foto_url) return `<img src="${esc(ME.foto_url)}" alt="Foto ${esc(ME.nama || 'saya')}">`;
  return esc(initials(ME && ME.nama));
}
function pasangAvatarSaya() {
  const cls = avClass(ME && ME.nama);
  const side = document.getElementById('sideAvatar');
  const top = document.getElementById('topAvatar');
  if (side) { side.innerHTML = avatarSayaHTML(''); side.className = 'avatar ' + cls; }
  if (top) { top.innerHTML = avatarSayaHTML('sm'); top.className = 'avatar sm ' + cls; }
}
function riwayatNoHpHTML(k) {
  const rows = (k && k.riwayat_no_hp) || [];
  const lama = rows.filter(r => !r.aktif);
  if (!lama.length) return '';
  return `<div class="meta" style="margin-top:4px">Riwayat nomor lama: ${lama.map(r => `${esc(r.no_hp)} <span class="badge slate">${esc(r.label || 'Nomor lama')}</span>${r.sumber ? ' <span class="muted">(' + esc(r.sumber) + ')</span>' : ''}`).join(' • ')}</div>`;
}
const PROGRAM_LABEL = { PB: 'PB — Pembebasan Bersyarat', CB: 'CB — Cuti Bersyarat', CMB: 'CMB — Cuti Menjelang Bebas', ASIMILASI: 'Asimilasi', CMK: 'CMK — Cuti Mengunjungi Keluarga', MUTASI: 'Mutasi/Pindah', PEMBINAAN_AWAL: 'Pembinaan Awal', GRASI: 'Grasi', PERUBAHAN_PIDANA: 'Perubahan Pidana', PERAWATAN_LPAS: 'Perawatan di LPAS', PEMBINAAN_LPKA: 'Pembinaan di LPKA', DIVERSI: 'Diversi Anak', PENGAWASAN: 'Pidana Pengawasan', KERJA_SOSIAL: 'Pidana Kerja Sosial', AFTER_CARE: 'After Care' };
const programLabel = k => PROGRAM_LABEL[k] || k || '-';
// v1.68 — daftar langsung satu sumber (agama sama di wizard klien,
// penjamin, dan ubah data); nilai lama di luar daftar tetap terpilih.
const AGAMA_LIST = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'];
function agamaOptions(sel) {
  const keep = sel && !AGAMA_LIST.includes(sel) ? `<option selected>${esc(sel)}</option>` : '';
  return '<option value="">— Pilih —</option>' + keep
    + AGAMA_LIST.map(a => `<option ${sel === a ? 'selected' : ''}>${a}</option>`).join('');
}
const JALUR_KUHAP = ['Keadilan Restoratif', 'Pengakuan Bersalah', 'Diversi', 'Mediasi Penal', 'Pemeriksaan Biasa'];
const JENIS_JADWAL = ['Wajib Lapor', 'Home Visit', 'Konseling', 'Pendampingan', 'Sidang'];
// v1.54 — kamus tampil: nilai tersimpan jadwal tidak diubah,
// labelnya Kunjungan Rumah.
const JENIS_JADWAL_LABEL = { 'Home Visit': 'Kunjungan Rumah' };
function jenisJadwalLabel(j) { return JENIS_JADWAL_LABEL[j] || j || '-'; }

// v1.59 — session idle 30 menit (cermin server): aktivitas
// memperpanjang; habis -> kembali ke login, data lama dibersihkan
// dari layar supaya Back tidak menampilkannya lagi.
const SESI_IDLE_MS = 30 * 60 * 1000;
let SESI_AKTIF_TERAKHIR = Date.now();
['click', 'keydown', 'touchstart'].forEach(ev =>
  window.addEventListener(ev, () => { SESI_AKTIF_TERAKHIR = Date.now(); }, { passive: true }));
function sesiBerakhirKeLogin(pesan) {
  // v2.07 — dulu `if (!ME) return;` di baris pertama: bila ME
  // sudah kosong tetapi overlay/shell masih tampil (mis. sesi
  // berakhir selagi start() berjalan), tidak ada yang melepas
  // overlay. Kini hanya berhenti bila memang sudah di login
  // bersih; selain itu jalur lepas di bawah selalu jalan.
  const shellKini = document.getElementById('appShell');
  const loginKini = document.getElementById('loginView');
  const overlayKini = document.getElementById('loadingOverlay');
  if (!ME && shellKini && shellKini.classList.contains('hidden')
      && loginKini && !loginKini.classList.contains('hidden')
      && !overlayKini) return; // v2.10 overlay hanya ada sesudah login eksplisit; tidak ada elemen = bersih
  AUTH_SEQ_V207++;
  tandaiMasukEksplisitV211(false); // v2.11 penjaga overlay aktif lagi di form login
  tandaiSesiMungkinAktifV210(false); // v2.10 login berikutnya tampil langsung
  ME = null;
  try { history.replaceState(null, '', '#/'); } catch (e) {}
  const v = document.getElementById('appView');
  if (v) v.innerHTML = '';
  try { sembunyikanLoadingMenu(menuLoadingSeq); } catch (e) { /* v2.07 overlay menu gagal dilepas tidak menahan login */ }
  document.getElementById('appShell').classList.add('hidden');
  const gantiPwKini = document.getElementById('changePwView');
  if (gantiPwKini) gantiPwKini.classList.add('hidden'); // v2.07 shell ganti password tidak menindih login
  document.getElementById('loginView').classList.remove('hidden');
  // v2.04 — login tampil lagi sesudah sesi berakhir: urutan masuk
  // diputar ulang dari awal (sebelumnya animasi sekali jalan sudah
  // habis selagi di dalam aplikasi, jadi form tampil tanpa animasi).
  // v2.06 — bila sesi berakhir selagi overlay loading setelah
  // login masih tampil, overlay hilang paksa seketika (tanpa
  // minimum/fade) supaya tidak menindih login.
  try { hideLoadingOverlay(true); } catch (e) { const ovLepas = document.getElementById('loadingOverlay'); if (ovLepas && ovLepas.parentNode) ovLepas.parentNode.removeChild(ovLepas); } // v2.10 overlay dibuang dari dokumen
  putarAnimasiMasukAuthV204(document.getElementById('loginView'));
  if (pesan) toast(pesan, 'err');
}
setInterval(() => {
  if (ME && Date.now() - SESI_AKTIF_TERAKHIR > SESI_IDLE_MS) {
    fetch('/api/logout', { method: 'POST' }).catch(() => {});
    sesiBerakhirKeLogin('Sesi berakhir karena tidak aktif — silakan login ulang');
  }
}, 30000);
async function api(path, opts = {}) {
  // v2.07 — batas waktu tiap permintaan API: dulu fetch tanpa
  // timeout, jadi server/tunnel yang menggantung menahan boot,
  // tombol login (disabled "Memeriksa…"), dan start() selamanya
  // tanpa jalur lepas. Bawaan 30 detik (permintaan berat lama
  // tetap muat); jalur auth memakai timeoutMs lebih pendek.
  const { timeoutMs, ...opsiFetch } = opts || {};
  const batasMs = Number(timeoutMs) > 0 ? Number(timeoutMs) : 30000;
  let pengendali = null, timerBatas = null;
  if (typeof AbortController !== 'undefined' && !opsiFetch.signal) {
    pengendali = new AbortController();
    opsiFetch.signal = pengendali.signal;
    timerBatas = setTimeout(() => { try { pengendali.abort(); } catch (e) {} }, batasMs);
  }
  let r;
  try {
    r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opsiFetch });
  } catch (e) {
    if (timerBatas) clearTimeout(timerBatas);
    if (e && (e.name === 'AbortError' || e.code === 20)) {
      const errBatas = new Error('Koneksi ke server terlalu lama — coba lagi.');
      errBatas.status = 0; errBatas.timeout = true; throw errBatas;
    }
    throw e;
  }
  if (timerBatas) clearTimeout(timerBatas);
  const t = await r.json().catch(() => ({}));
  if (r.ok) SESI_AKTIF_TERAKHIR = Date.now();
  if (!r.ok) {
    // Session habis/logout di tengah jalan: jangan tampilkan data
    // lama, kembali ke login (Back pun dijaga cek session).
    if (r.status === 401 && ME && !path.startsWith('/api/login')) {
      sesiBerakhirKeLogin(t.error || 'Sesi berakhir — silakan login ulang');
    }
    const err = new Error(t.error || ('HTTP ' + r.status)); err.status = r.status; err.data = t; throw err;
  }
  return t;
}
/* v1.16: tambah N hari kerja ke tanggal — lewati Sabtu–Minggu, libur
   nasional, dan cuti bersama. Daftar tanggal dimuat sinkron dari server
   sebelum file ini (satu sumber tabel SKB 2026–2027), jadi hasil cermin
   browser identik dengan server. Tahun di luar tabel hanya melewati
   Sabtu–Minggu. */
const HARI_LIBUR_SKB_SET = new Set(Array.isArray(window.HARI_LIBUR_SKB) ? window.HARI_LIBUR_SKB : []);
function adalahHariKerjaISO(iso, dow) {
  return dow !== 0 && dow !== 6 && !HARI_LIBUR_SKB_SET.has(iso);
}
function tambahHariKerja(tglISO, n) {
  if (!tglISO) return '';
  const awal = String(tglISO).slice(0, 10);
  const jml = Number(n);
  if (!Number.isFinite(jml)) return '';
  if (window.dayjs) {
    const d = window.dayjs(awal);
    if (!d.isValid()) return '';
    if (jml <= 0) return d.format('YYYY-MM-DD');
    let sisa = Math.floor(jml), cur = d;
    while (sisa > 0) {
      cur = cur.add(1, 'day');
      if (adalahHariKerjaISO(cur.format('YYYY-MM-DD'), cur.day())) sisa--;
    }
    return cur.format('YYYY-MM-DD');
  }
  const d = new Date(awal + 'T00:00:00'); if (isNaN(d)) return '';
  const formatLokal = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (jml <= 0) return formatLokal(d);
  let sisa = Math.floor(jml);
  while (sisa > 0) {
    d.setDate(d.getDate() + 1);
    if (adalahHariKerjaISO(formatLokal(d), d.getDay())) sisa--;
  }
  return formatLokal(d);
}
/* v1.70: tanggal pengingat pengakhiran H-7 — cermin browser dari
   tanggalPengingatH7 server. H-7 kalender dari tanggal akhir; bila
   jatuh Sabtu/Minggu/libur nasional/cuti bersama (daftar SKB yang
   sama dari server), dimajukan ke hari kerja sebelumnya. Tanggal
   akhir/jatuh tempo tidak berubah. Tanggal tidak sah -> ''. */
function tanggalPengingatH7(tglAkhirISO) {
  if (!tglAkhirISO) return '';
  const iso = String(tglAkhirISO).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  if (window.dayjs) {
    let cur = window.dayjs(iso);
    if (!cur.isValid() || cur.format('YYYY-MM-DD') !== iso) return '';
    cur = cur.subtract(7, 'day');
    while (!adalahHariKerjaISO(cur.format('YYYY-MM-DD'), cur.day())) cur = cur.subtract(1, 'day');
    return cur.format('YYYY-MM-DD');
  }
  const d = new Date(iso + 'T00:00:00'); if (isNaN(d)) return '';
  if (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` !== iso) return '';
  const formatLokal = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  d.setDate(d.getDate() - 7);
  while (!adalahHariKerjaISO(formatLokal(d), d.getDay())) d.setDate(d.getDate() - 1);
  return formatLokal(d);
}
function jenisLitmasByKode(kode) { return (JENIS_LITMAS || []).find(j => j.kode === kode) || null; }
function sisaHariKerjaText(n) {
  if (n === null || n === undefined) return '';
  if (n < 0) return `Lewat ${-n} hari kerja`;
  if (n === 0) return 'Tenggat hari ini';
  return `Sisa ${n} hari kerja`;
}
function sisaHariKerjaBadge(n) {
  if (n === null || n === undefined) return '';
  if (n < 0) return `<span class="badge danger">${sisaHariKerjaText(n)}</span>`;
  if (n <= 2) return `<span class="badge warn">${sisaHariKerjaText(n)}</span>`;
  return `<span class="badge">${sisaHariKerjaText(n)}</span>`;
}
function residivisBadge(k) { return k && (k.residivis === 1 || k.residivis === true || k.residivis === '1') ? '<span class="badge danger" title="Residivis (data) — penanda lama dari data impor">R</span>' : ''; }
// v1.20.5 tambahan — penanda KEDUA, terpisah dari R di atas: klien yang punya
// kedudukan Selesai DAN Aktif (pernah berakhir lalu aktif lagi). Bukan
// penanda lama, bukan gabungan — keduanya bisa muncul bersamaan.
function residivisGandaBadge(k) { return k && (k.residivis_ganda === 1 || k.residivis_ganda === true || k.residivis_ganda === '1') ? '<span class="badge warn" title="Pernah berakhir lalu aktif lagi — punya kedudukan Selesai dan Aktif">Aktif lagi</span>' : ''; }
async function loadJenisLitmas() {
  try { const d = await api('/api/ref-form/jenis_litmas'); JENIS_LITMAS = Array.isArray(d) && d.length ? d : DEFAULT_JENIS_LITMAS; }
  catch (e) { JENIS_LITMAS = DEFAULT_JENIS_LITMAS; }
}

/* ---------- Toast & modal (pengganti alert/prompt/confirm) ---------- */
function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'err' ? 'err' : 'ok');
  el.innerHTML = `<span class="t-ico">${type === 'err' ? '✕' : '✓'}</span><span>${esc(msg)}</span>`;
  $('#toastRoot').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 4200);
}
function openModal(title, bodyHTML, footHTML = '') {
  if (typeof bersihkanPreviewFile === 'function') bersihkanPreviewFile(); // v1.84 modal baru menggantikan preview
  // v1.68 — bila referensi form belum termuat/gagal, muat di latar;
  // panel saran membaca daftar terbaru saat dibuka (lihat
  // jadikanDropdownSaran), jadi modal tidak perlu menunggu.
  if (typeof pastikanRefForm === 'function') pastikanRefForm().catch(() => {});
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHTML;
  $('#modalFoot').innerHTML = footHTML;
  $('#modalRoot').classList.remove('hidden');
  const f = $('#modalBody input, #modalBody select, #modalBody textarea');
  if (f) f.focus();
}
function closeModal() {
  if (typeof PREVIEW_FILE !== 'undefined' && PREVIEW_FILE) { tutupPreviewFile(); return; } // v1.84 Tutup preview kembali ke modal sebelumnya
  if (typeof bersihkanCropFoto === 'function') bersihkanCropFoto();
  const m = document.querySelector('.modal'); if (m) m.classList.remove('modal-preview');
  $('#modalRoot').classList.add('hidden'); $('#modalBody').innerHTML = ''; $('#modalFoot').innerHTML = '';
}
/* ---------- v1.84 — Preview file dulu, baru Download ----------
   Aturan Fayhsa 17 Des 2026: SEMUA file yang bisa diunduh dibuka
   sebagai pratinjau di modal dulu; unduhan sungguhan hanya dari
   tombol Download di modal itu. Satu pintu bukaPreviewFile:
   file diambil dari endpoint unduh EXISTING yang bergerbang sama
   (scope server tidak berubah, tidak ada jalur publik baru),
   ditampilkan dari salinan di memori browser (PDF/HTML iframe,
   gambar img, format lain keterangan), tombol Download memakai
   nama file dari header server (format rapi v1.80 dsb.) atau nama
   cadangan permukaan pemanggil. Nama file mentah tidak ditampilkan.
   Modal tidak menumpuk: preview menggantikan isi modal yang sedang
   terbuka (node DOM-nya disimpan utuh, isian form tidak hilang),
   Tutup mengembalikan modal sebelumnya; tanpa modal sebelumnya
   Tutup menutup modal. */
let PREVIEW_FILE = null; // { blobUrl, sebelumnya: {judul, body, foot} | null }
function bersihkanPreviewFile() {
  if (PREVIEW_FILE && PREVIEW_FILE.blobUrl) { try { URL.revokeObjectURL(PREVIEW_FILE.blobUrl); } catch (e) {} }
  PREVIEW_FILE = null;
  const m = document.querySelector('.modal'); if (m) m.classList.remove('modal-preview');
}
function tutupPreviewFile() {
  const sebelum = PREVIEW_FILE && PREVIEW_FILE.sebelumnya;
  bersihkanPreviewFile();
  if (!sebelum) {
    if (typeof bersihkanCropFoto === 'function') bersihkanCropFoto();
    $('#modalRoot').classList.add('hidden'); $('#modalBody').innerHTML = ''; $('#modalFoot').innerHTML = '';
    return;
  }
  $('#modalTitle').textContent = sebelum.judul;
  const body = $('#modalBody'), foot = $('#modalFoot');
  body.innerHTML = ''; foot.innerHTML = '';
  body.appendChild(sebelum.body); foot.appendChild(sebelum.foot);
  $('#modalRoot').classList.remove('hidden');
}
function namaFileDariHeaderV184(header, cadangan) {
  const h = String(header || '');
  const bintang = h.match(/filename\*=UTF-8''([^;]+)/i);
  if (bintang) { try { return decodeURIComponent(bintang[1].trim().replace(/^"|"$/g, '')); } catch (e) {} }
  const biasa = h.match(/filename="?([^";]+)"?/i);
  if (biasa) return biasa[1].trim();
  return cadangan || 'dokumen';
}
function jenisPreviewV184(contentType, namaFile) {
  const ct = String(contentType || '').toLowerCase();
  const ext = String(namaFile || '').toLowerCase().match(/\.[a-z0-9]+$/);
  const e = ext ? ext[0] : '';
  if (ct.includes('application/pdf') || e === '.pdf') return 'pdf';
  if (ct.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(e)) return 'gambar';
  if (ct.includes('text/html') || e === '.html' || e === '.htm') return 'html';
  return 'lain'; // DOC/DOCX/CSV/format lain: keterangan + Download
}
function labelFormatV184(contentType, namaFile) {
  const ext = String(namaFile || '').toUpperCase().match(/\.([A-Z0-9]+)$/);
  if (ext) return ext[1];
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('wordprocessingml')) return 'DOCX';
  if (ct.includes('msword')) return 'DOC';
  if (ct.includes('csv')) return 'CSV';
  return 'file ini';
}
function ukuranFileV184(bytes) {
  const b = Number(bytes) || 0;
  if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  return Math.max(1, Math.round(b / 1024)) + ' KB';
}
// Tombol permukaan pemanggil: klik membuka preview, bukan unduh.
function tombolPreviewHTML(url, label, judul, cls, namaCadangan) {
  return `<button type="button" class="${esc(cls || 'ghost sm')}" data-preview-url="${esc(url)}" data-preview-judul="${esc(judul || label || 'Pratinjau File')}"${namaCadangan ? ` data-preview-nama="${esc(namaCadangan)}"` : ''}>${label}</button>`;
}
async function bukaPreviewFile(url, judul, namaCadangan) {
  if (!url) return;
  const root = $('#modalRoot'), body = $('#modalBody'), foot = $('#modalFoot');
  let sebelum = null;
  if (PREVIEW_FILE) {
    sebelum = PREVIEW_FILE.sebelumnya; // preview mengganti preview: tetap satu modal
    bersihkanPreviewFile();
  } else if (!root.classList.contains('hidden')) {
    const fragBody = document.createDocumentFragment();
    while (body.firstChild) fragBody.appendChild(body.firstChild);
    const fragFoot = document.createDocumentFragment();
    while (foot.firstChild) fragFoot.appendChild(foot.firstChild);
    sebelum = { judul: $('#modalTitle').textContent, body: fragBody, foot: fragFoot };
  }
  PREVIEW_FILE = { blobUrl: null, sebelumnya: sebelum };
  const modalEl = document.querySelector('.modal'); if (modalEl) modalEl.classList.add('modal-preview');
  $('#modalTitle').textContent = judul || 'Pratinjau File';
  body.innerHTML = '<p class="muted" style="margin:12px 0">Memuat pratinjau…</p>';
  foot.innerHTML = '<button class="ghost" onclick="closeModal()">Tutup</button>';
  root.classList.remove('hidden');
  const sesi = PREVIEW_FILE;
  try {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (!r.ok) throw new Error(r.status === 403 ? 'Anda tidak berhak membuka file ini.' : 'File tidak ditemukan atau gagal dimuat.');
    const blob = await r.blob();
    if (PREVIEW_FILE !== sesi) return; // sudah ditutup/diganti selagi memuat
    const nama = namaFileDariHeaderV184(r.headers.get('content-disposition'), namaCadangan);
    const jenis = jenisPreviewV184(r.headers.get('content-type') || blob.type, nama);
    sesi.blobUrl = URL.createObjectURL(blob);
    const meta = `<p class="muted small" style="margin:0 0 10px">${esc(judul || 'File')} • ${ukuranFileV184(blob.size)}</p>`;
    if (jenis === 'gambar') {
      body.innerHTML = meta + `<div class="preview-file-gambar"><img src="${sesi.blobUrl}" alt="Pratinjau ${esc(judul || 'file')}"></div>`;
    } else if (jenis === 'pdf') {
      body.innerHTML = meta + `<iframe class="preview-file-frame" src="${sesi.blobUrl}" title="Pratinjau ${esc(judul || 'file')}"></iframe>`;
    } else if (jenis === 'html') {
      body.innerHTML = meta + `<iframe class="preview-file-frame" sandbox="allow-scripts allow-modals" src="${sesi.blobUrl}" title="Pratinjau ${esc(judul || 'file')}"></iframe>`;
    } else {
      body.innerHTML = meta + `<div class="preview-file-keterangan"><p><b>Pratinjau tidak tersedia untuk format ${esc(labelFormatV184(r.headers.get('content-type') || blob.type, nama))}.</b></p><p class="muted">File tetap bisa diunduh — klik tombol <b>Download</b> di bawah ini.</p></div>`;
    }
    foot.innerHTML = `<button class="ghost" onclick="closeModal()">Tutup</button><a class="primary btn-link" href="${sesi.blobUrl}" download="${esc(nama)}">⬇ Download</a>`;
  } catch (e) {
    if (PREVIEW_FILE !== sesi) return;
    body.innerHTML = `<p class="muted" style="margin:12px 0">${esc(e.message || 'Pratinjau gagal dimuat.')}</p>`;
    foot.innerHTML = '<button class="ghost" onclick="closeModal()">Tutup</button>';
  }
}
// Satu pintu klik preview + jaring pengaman: tautan unduh lama yang
// lolos dari permukaan mana pun tetap masuk preview, tidak langsung
// mengunduh/membuka tab file. Tautan eksternal (draft Google Docs)
// bukan unduhan Monalisa dan tidak disentuh.
const POLA_UNDUH_V184 = /^\/api\/(dokumen\/\d+\/download|import\/[a-z-]*template|sidang\/\d+\/(laporan|rekap-absensi-pk)|klien\/\d+\/(foto|dokumen-pembimbingan)|profil\/foto|litmas\/\d+\/sprint|surat-tugas\/\d+\/cetak)(\?|$)/; // v1.92 dokumen pembimbingan ikut preview
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-preview-url]');
  if (el) {
    e.preventDefault(); e.stopPropagation();
    bukaPreviewFile(el.getAttribute('data-preview-url'), el.getAttribute('data-preview-judul'), el.getAttribute('data-preview-nama') || undefined);
    return;
  }
  const a = e.target.closest && e.target.closest('a[href]');
  if (a && !a.hasAttribute('download')) {
    const href = a.getAttribute('href') || '';
    if (POLA_UNDUH_V184.test(href)) {
      e.preventDefault(); e.stopPropagation();
      bukaPreviewFile(href, (a.textContent || 'Pratinjau File').replace(/^[⬇🖨\s]+/, '').trim() || 'Pratinjau File');
    }
  }
}, true);
// v1.73 — modal satu tugas: tab di dalam modal, satu seksi tampil
// sekali waktu (field seksi lain tetap di DOM, nilai tidak hilang).
function modalTab(btn, id) {
  const wrap = btn.closest('.modal-tabs-wrap'); if (!wrap) return;
  // hanya tab/panel milik wrap ini (tab bersarang tidak ikut berubah)
  wrap.querySelectorAll('.modal-tabs button').forEach(b => {
    if (b.closest('.modal-tabs-wrap') === wrap) b.classList.toggle('active', b === btn);
  });
  wrap.querySelectorAll('.modal-tab-panel').forEach(p => {
    if (p.closest('.modal-tabs-wrap') === wrap) p.classList.toggle('hidden', p.id !== id);
  });
}
function modalTabsHTML(tabs, aktif) {
  return `<div class="modal-tabs" role="tablist">${tabs.map(([id, label]) =>
    `<button type="button" class="${id === aktif ? 'active' : ''}" onclick="modalTab(this,'${id}')">${label}</button>`).join('')}</div>`;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
function confirmModal(title, text, okLabel, onOk) {
  window._confirmOk = onOk;
  openModal(title, `<p>${esc(text)}</p>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="danger solid" onclick="closeModal(); window._confirmOk && window._confirmOk()">${esc(okLabel)}</button>`);
}

/* ---------- Ikon SVG inline ---------- */
const IC = {
  home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 15.2c2.6.3 4.7 1.8 5.5 4.3"/></svg>',
  book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
  shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5.5v5.6c0 5 3.4 8.6 8 10.4 4.6-1.8 8-5.4 8-10.4V5.5L12 2z"/><path d="m9 12 2 2 4-4.5"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gavel: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 13-7.5 7.5a2.12 2.12 0 1 1-3-3L11 10"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/></svg>',
  briefcase: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  clipboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/></svg>',
  alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.9-3.4 3.6-5.2 7-5.2s6.1 1.8 7 5.2"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h4l1.5 5L8 10a13 13 0 0 0 6 6l2-2.5 5 1.5v4a2 2 0 0 1-2.2 2A18 18 0 0 1 3 5.2 2 2 0 0 1 5 3z"/></svg>',
  map: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
};
const ico = (name, size) => (IC[name] || '').replace('width="18" height="18"', `width="${size || 18}" height="${size || 18}"`);

/* ---------- Pipeline alur bisnis ---------- */
const STAGES = [
  { key: 'registrasi', label: 'Registrasi', desc: 'Klien didaftarkan Kasubsi Registrasi: identitas, alamat, penjamin, perkara, dan Penunjukan PK dilakukan.' },
  { key: 'litmas', label: 'Litmas', desc: 'PK menyusun Penelitian Kemasyarakatan atas permintaan pemohon (pengadilan/Lapas/Rutan) sebelum tenggat.' },
  { key: 'rekomendasi', label: 'Rekomendasi', desc: 'Hasil Litmas selesai: rekomendasi PK — layak/tidak layak, beserta syarat dan program yang diusulkan.' },
  { key: 'tpp', label: 'Sidang TPP', desc: 'Tim Pengamat Pemasyarakatan (TPP) membahas rekomendasi Litmas dan memutuskan usulan program.' },
  { key: 'program', label: 'Program Aktif', desc: 'Program berjalan: PB / CB / CMB / Asimilasi / Diversi / Pidana Pengawasan / Pidana Kerja Sosial.' },
  { key: 'bimbingan', label: 'Bimbingan', desc: 'PK membimbing & mengawasi: Wajib Lapor, Kunjungan Rumah, Konseling, dan Bimbingan Kerja.' },
  { key: 'selesai', label: 'Pembimbingan Berakhir', desc: 'Masa program berakhir, seluruh kewajiban terpenuhi, dan klien dinyatakan selesai dibimbing.' },
];
function pipelineStage(k) {
  if (!k) return 0;
  // v1.24 — tahap diturunkan dari keaktifan (§2.1) + Litmas, BUKAN dari
  // status tersimpan (status HANYA turunan — keputusan Fayhsa 11 Des 2026
  // 12:37 WIB). Aktif = Aktif Bimbingan (tahap 5 Bimbingan); berakhir =
  // selesai (7); belum aktif bimbingan = dari Litmas (Selesai → 2 Rekomendasi,
  // ada Litmas → 1, tanpa Litmas → 0 Registrasi). Tahap 3 (Sidang TPP)
  // dan 4 (Program Aktif) tidak lagi diturunkan dari status tersimpan —
  // sidang berjalan tercatat di alur kasus, bukan di status klien.
  if (k.keaktifan === 'berakhir') return 7;
  if (k.keaktifan === 'aktif') return 5;
  if ((k.litmas || []).some(l => l.status === 'Selesai')) return 2;
  if ((k.litmas || []).length) return 1;
  return 0;
}
function stepperHTML(k) {
  const cur = pipelineStage(k);
  const doneAll = cur >= 7;
  return `<div class="pipeline">${STAGES.map((s, i) => {
    const cls = doneAll || i < cur ? 'done' : (i === cur ? 'active' : '');
    const mark = (doneAll || i < cur) ? '✓' : (i + 1);
    return `<div class="pipe-step ${cls}"><div class="pipe-dot">${mark}</div><div class="pipe-label">${s.label}</div></div>`;
  }).join('')}</div>
  <div class="pipe-desc">Langkah saat ini: <b>${doneAll ? 'Pembimbingan Berakhir' : STAGES[cur].label}</b></div>`;
}
function litmasStatusBadge(st) {
  const label = st === 'Selesai' ? 'Litmas Selesai' : st;
  return `<span class="badge ${st === 'Selesai' ? '' : st === 'Diproses' ? 'info' : 'warn'}"><span class="dot"></span>${esc(label || '-')}</span>`;
}
function statusBadge(st) {
  const m = { 'Registrasi': 'info', 'Litmas': 'violet', 'Rekomendasi': 'violet', 'Sidang TPP': 'gold', 'Program Aktif': 'gold', 'Pembimbingan': '', 'Selesai': 'slate' };
  return `<span class="badge ${m[st] || 'slate'}"><span class="dot"></span>${esc(st || '-')}</span>`;
}
// v1.24 — lencana keaktifan turunan: SATU-SATUNYA penanda status klien
// di tampilan (Daftar Klien, Profil Klien 360, Buku Registrasi). Status
// tersimpan (k.status) tidak lagi ditampilkan sebagai status klien di
// mana pun; statusBadge di atas tetap dipakai untuk status Litmas,
// kedudukan, jadwal, dan modul lain yang memang punya status sendiri.
// v1.25 — klien bebas murni (flag k.bebas_murni, sub-himpunan di dalam
// Berakhir) mendapat lencana tambahan supaya tidak hilang di angka Berakhir.
function keaktifanBadge(k) {
  if (!k) return '';
  if (k.keaktifan === 'aktif') return '<span class="badge">Aktif Bimbingan</span>';
  if (k.keaktifan === 'belum_aktif') return '<span class="badge slate">Belum Aktif Bimbingan</span>';
  if (k.keaktifan === 'litmas_saja') return '<span class="badge slate">Litmas Saja</span>';
  // v1.93 — Berakhir terarsip otomatis (turunan, riwayat tetap).
  return '<span class="badge slate" title="Pembimbingan berakhir — klien terarsip otomatis, riwayat tetap bisa dilihat">Berakhir — Arsip</span>' + (k.bebas_murni ? ' <span class="badge slate" title="Bebas Murni — Litmas selesai dan masa pidana sudah lewat">Bebas Murni</span>' : '');
}
function klienArsipBerakhirUI(k) { return !!k && (k.keaktifan === 'berakhir' || k.arsip_berakhir === 1); }
function risikoBadge(r) {
  return r === 'Tinggi' ? '<span class="badge danger">Risiko Tinggi</span>'
    : r === 'Sedang' ? '<span class="badge warn">Risiko Sedang</span>'
    : r === 'Rendah' ? '<span class="badge">Risiko Rendah</span>' : '<span class="badge slate">Risiko Belum dinilai</span>';
}
function urgencyBadge(deadline) {
  const d = daysUntil(deadline);
  if (d === null) return '<span class="badge slate">Tanpa tenggat</span>';
  if (d < 0) return `<span class="badge danger">Lewat ${-d} hari</span>`;
  if (d === 0) return '<span class="badge danger">Tenggat hari ini</span>';
  if (d <= 2) return `<span class="badge danger">Mendesak • ${d} hari lagi</span>`;
  if (d <= 7) return `<span class="badge warn">Segera • ${d} hari lagi</span>`;
  return `<span class="badge">${d} hari lagi</span>`;
}
function emptyState(icon, title, text, cta) {
  return `<div class="empty"><div class="empty-ico">${icon}</div><b>${title}</b><p>${text}</p>${cta || ''}</div>`;
}

/* ---------- Grafik SVG murni ---------- */
function donutSVG(parts, total, centerLabel) {
  // v1.27 — pemetaan warna keaktifan eksplisit label->warna (jangan andalkan
  // urutan Object.entries); label lain memakai palet lama (navy dulu).
  const KEAKTIFAN_WARNA = { 'Aktif Bimbingan': '#C9A227', 'Berakhir': '#0B1F3A', 'Belum Aktif Bimbingan': '#C7D2DE' };
  const C = 2 * Math.PI * 54, colors = ['#0F2A4A', '#C9A227', '#0E9F6E', '#0284C7', '#7C3AED', '#D97706', '#DC2626'];
  let off = 0;
  const segs = parts.map((p, i) => {
    const frac = total ? p.value / total : 0;
    const len = frac * C;
    const warna = KEAKTIFAN_WARNA[p.label] || colors[i % colors.length];
    const s = `<circle class="donut-seg${p.label === 'Berakhir' ? ' donut-seg-berakhir' : ''}" cx="64" cy="64" r="54" fill="none" stroke="${warna}" stroke-width="13" stroke-dasharray="${Math.max(len - 2, 0)} ${C - Math.max(len - 2, 0)}" stroke-dashoffset="${-off}" />`;
    off += len; return s;
  }).join('');
  return `<div class="chart-wrap"><svg class="donut" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label="Grafik donut">
    <circle cx="64" cy="64" r="54" fill="none" stroke="#EDF1F6" style="stroke:var(--line-2)" stroke-width="13" />
    ${total ? segs : ''}
    <text x="64" y="60" text-anchor="middle" font-size="22" font-weight="300" fill="#0B1F3A" style="fill:var(--ink);font-variant-numeric:tabular-nums">${total}</text>
    <text x="64" y="80" text-anchor="middle" font-size="11" fill="#64748B" style="fill:var(--muted);font-variant-numeric:tabular-nums">${esc(String(centerLabel).toUpperCase())}</text></svg>
    <ul class="legend">${parts.map((p, i) => `<li><span class="sw${p.label === 'Berakhir' ? ' sw-berakhir' : ''}" style="background:${KEAKTIFAN_WARNA[p.label] || colors[i % colors.length]}"></span>${esc(p.label)}<b>${p.value}</b></li>`).join('')}</ul></div>`;
}
function barsHTML(parts, max) {
  const colors = ['', 'gold', 'green'];
  return parts.map((p, i) => `<div class="bar-row"><span>${esc(p.label)}</span><div class="bar-track"><div class="bar-fill ${colors[i % 3]}" style="width:${max ? Math.round(p.value / max * 100) : 0}%"></div></div><b>${p.value}</b></div>`).join('');
}
/* v1.33 — batang stacked dua warna: Aktif (emas) vs Berakhir (navy),
   selaras warna donut keaktifan. Panjang batang = Aktif + Berakhir;
   Belum Aktif Bimbingan dan Litmas Saja TIDAK masuk segmen, jadi total
   batang bukan seluruh klien (dijelaskan di subjudul/legenda kartu). */
function stackedBarsHTML(parts) {
  const rows = (parts || []).map(p => ({ label: p.label, aktif: p.aktif || 0, berakhir: p.berakhir || 0 }));
  const maks = Math.max(...rows.map(p => p.aktif + p.berakhir), 1);
  const totAktif = rows.reduce((a, p) => a + p.aktif, 0);
  const totBerakhir = rows.reduce((a, p) => a + p.berakhir, 0);
  const lebar = v => Math.round(v / maks * 1000) / 10;
  return `<ul class="legend stack-legend">
      <li><span class="sw sw-aktif"></span>Aktif Bimbingan<b>${totAktif}</b></li>
      <li><span class="sw sw-berakhir"></span>Berakhir — Arsip<b>${totBerakhir}</b></li>
    </ul>` + rows.map(p => `<div class="bar-row bar-row-stack"><span>${esc(p.label)}</span>
      <div class="bar-track bar-track-stack" role="img" aria-label="${esc(p.label)}: ${p.aktif} aktif bimbingan, ${p.berakhir} berakhir" title="Aktif Bimbingan ${p.aktif} • Berakhir ${p.berakhir}">
        <div class="bar-seg bar-seg-aktif" style="width:${lebar(p.aktif)}%"></div><div class="bar-seg bar-seg-berakhir" style="width:${lebar(p.berakhir)}%"></div>
      </div>
      <span class="bar-stack-nilai"><b>${p.aktif + p.berakhir}</b> <span class="muted small">${p.aktif} aktif bimbingan • ${p.berakhir} berakhir</span></span></div>`).join('');
}

/* ---------- Auth ---------- */
// v1.90 — panah tombol Masuk Aplikasi layout v8; dipasang ulang
// sesudah login() selesai supaya tidak hilang jadi teks polos.
const PANAH_LOGIN_V190 = '<svg class="panah-masuk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
// v2.15 — kunci emas tombol Masuk (preview variatif); dipasang
// ulang hanya bila markup lama tanpa ikon (campuran cache).
const KUNCI_LOGIN_V215 = '<svg class="ikon-kunci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="12" r="3.5"/><path d="M10 12h10M16.5 12v3.6M20 12v2.8"/></svg>';
/* v2.16 — PENYEMBUH tampilan login variatif (screenshot HP
   Fayhsa 19 Des 2026: kaki kartu v2.15 tetapi ikon orang/
   gembok masih lama statis, tombol hanya panah tanpa kunci
   emas, Lupa password tanpa kunci kecil, logo M masih di
   chip, isian autofill kuning; Fayhsa bertanya ada overlay
   form login lain?). Diagnosis kode nyata: TIDAK ada form
   login duplikat/overlay form lain dan app.js tidak pernah
   me-render ulang form login — satu-satunya form adalah
   #formLogin di index.html (ganti password shell kedua).
   Nomor versi kaki kartu hanya membuktikan app.js di disk
   server baru (server mencetak APP_VERSION dari app.js),
   BUKAN index.html/style.css yang ter-render ikut baru:
   pull tidak utuh / campuran cache menyajikan markup+CSS
   lama di bawah app.js baru, persis gejala screenshot.
   Penyembuh ini memeriksa DOM yang BENAR-BENAR ter-render
   saat boot dan menaikkan markup lama di tempat (kunci
   emas tombol, kunci kecil Lupa password, orang+centang
   NIP, gembok ber-bagian, pupil mata, perisai, bintang,
   aurora/sapu, logo dilepas dari chip) + menyuntik CSS
   kritis bila style.css ter-render belum memuat aturan
   v2.15/v2.16 (termasuk anti-kuning autofill). Markup yang
   sudah baru tidak diubah sama sekali. Tanpa gerbang/
   timer/loading baru; isian tetap bisa diklik; kegagalan
   penyembuh tidak boleh mengganggu login. */
const KUNCI_KECIL_V216 = '<svg class="ikon-kunci-kecil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="12" r="3.5"/><path d="M10 12h10M16.5 12v3.6M20 12v2.8"/></svg>';
const ORANG_V216 = '<svg class="ikon-orang" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="orang-kepala" cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>';
const CEK_NIP_V216 = '<svg class="cek-nip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
const GEMBOK_V216 = '<svg class="ikon-gembok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="gembok-lengkung" d="M8 11V7a4 4 0 0 1 8 0v4"/><rect class="gembok-badan" x="4" y="11" width="16" height="10" rx="2"/><circle class="gembok-lubang" cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"/><path d="M12 16.2v2.3"/></svg>';
const PERISAI_V216 = '<svg class="ikon-perisai" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 2.6v5.2c0 4.6-3 8.4-7 10.2-4-1.8-7-5.6-7-10.2V5.6Z"/><path class="perisai-centang" d="M9 11.6l2.2 2.2L15.4 9.6"/></svg>';
const BINTANG_V216 = '<svg class="bintang" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"/></svg>';
/* CSS kritis v2.16 — hanya disuntik bila style.css yang
   ter-render belum memuat penandanya (campuran versi lama).
   Isinya sama dengan aturan style.css v2.15/v2.16 untuk
   ikon/logo/autofill + loop hidupnya, supaya markup lama
   yang disembuhkan tidak tampil sebagai SVG raksasa/statis
   di bawah CSS lama. */
const CSS_KRITIS_LOGIN_V216 = [
  '.auth-v8 .logo-asli{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;flex:none;width:56px;height:66px;object-fit:contain;display:block}',
  '@media(max-width:860px){.auth-v8 .logo-asli{width:48px;height:57px}}',
  /* v2.17 — layout tombol + ripple di CSS kritis: campuran
     CSS lama tidak lagi bisa membuat tombol memanjang. */
  '.auth-v8 .primary{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;width:100%;height:50px;min-height:50px;max-height:50px;flex:none;margin-top:20px;padding:13px;border:0;border-radius:12px;background:linear-gradient(160deg,#1B4A80,#0B1F3A);color:#fff;font-size:15px;font-weight:700;line-height:1.2;cursor:pointer}',
  '.auth-v8 .primary>*{flex:none}',
  '.auth-v8 .primary .teks-masuk{white-space:nowrap}',
  '.auth-v8 .primary .ripple{position:absolute;top:0;left:0;flex:none;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,0) 70%);transform:translate(-50%,-50%) scale(0);opacity:.9}',
  '.auth-v8 .primary.memuat{pointer-events:none;opacity:.92}',
  /* v2.29 — tombol tidak berubah ukuran/posisi hover/klik/
     loading juga pada campuran CSS lama. */
  '.auth-v8 .primary:hover,.auth-v8 .primary:active,.auth-v8 .primary:disabled,.auth-v8 .primary.memuat{transform:none!important;height:50px;min-height:50px;max-height:50px}',
  '.auth-v8 .field{position:relative}',
  '.auth-v8 .field>svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);width:18px;height:18px;opacity:.65;pointer-events:none}',
  '.auth-v8 .field.salah input{border-color:#E0655A;box-shadow:0 0 0 3px rgba(224,101,90,.3)}',
  '.auth-v8 .eye-btn{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;background:transparent;color:inherit;display:grid;place-items:center;padding:0;cursor:pointer}',
  '.auth-v8 .eye-btn svg{width:19px;height:19px}',
  '.auth-v8 .primary .ikon-kunci{width:19px;height:19px;flex:none;color:#E7CE6B;transform-origin:27% 50%}',
  '.auth-v8 .primary .panah-masuk{width:17px;height:17px;flex:none}',
  '.auth-v8 .lupa .ikon-kunci-kecil{width:13px;height:13px;vertical-align:-2px;margin-right:4px;color:#C9A227}',
  '.auth-v8 .field>svg.cek-nip{left:auto;right:13px;top:50%;width:20px;height:20px;color:#C9A227;opacity:0;transform:translateY(-50%) scale(.4) rotate(-18deg);transition:opacity .3s ease,transform .45s cubic-bezier(.22,.9,.3,1.5)}',
  '.auth-v8 #fieldUser.terisi>svg.cek-nip{opacity:1;transform:translateY(-50%) scale(1) rotate(0)}',
  '.auth-v8 .cek-nip path{stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .5s ease .08s}',
  '.auth-v8 #fieldUser.terisi .cek-nip path{stroke-dashoffset:0}',
  '.auth-v8 .ikon-perisai{width:15px;height:15px;vertical-align:-3px;margin-right:5px;color:#C9A227}',
  '.auth-v8 .bintang{width:13px;height:13px;vertical-align:-1px;color:#E7CE6B}',
  '.auth-v8 .field input:-webkit-autofill,.auth-v8 .field input:-webkit-autofill:hover,.auth-v8 .field input:-webkit-autofill:focus{-webkit-text-fill-color:#fff;caret-color:#E7CE6B;box-shadow:inset 0 0 0 1000px #22385C;transition:background-color 9999s ease-in-out 0s}',
  'html[data-tema="terang"] .auth-v8 .field input:-webkit-autofill,html[data-tema="terang"] .auth-v8 .field input:-webkit-autofill:hover,html[data-tema="terang"] .auth-v8 .field input:-webkit-autofill:focus{-webkit-text-fill-color:#0B1F3A;caret-color:#C9A227;box-shadow:inset 0 0 0 1000px #F2F7FC}',
  '@keyframes kunciGoyangV216{0%,72%,100%{transform:rotate(0)}80%{transform:rotate(-16deg)}88%{transform:rotate(11deg)}94%{transform:rotate(-5deg)}}',
  '@keyframes logoMelayangV216{0%,100%{transform:translateY(0) rotate(0) scale(1)}50%{transform:translateY(-5px) rotate(1.6deg) scale(1.03)}}',
  '@keyframes gembokIntipV216{0%,86%,100%{transform:rotate(0)}91%{transform:rotate(-11deg)}95%{transform:rotate(3deg)}}',
  '@keyframes mataKedipV216{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}',
  '@keyframes bintangKilauV216{0%,100%{transform:scale(.55) rotate(0);opacity:.45}50%{transform:scale(1.18) rotate(45deg);opacity:1}}',
  '.auth-v8.anim-masuk-jalan .primary .ikon-kunci{animation:kunciGoyangV216 5.5s ease-in-out 3.6s infinite}',
  '.auth-v8.anim-masuk-jalan .logo-asli{animation:logoMelayangV216 5.2s ease-in-out 2s infinite}',
  '.auth-v8 .ikon-gembok .gembok-lengkung{transform-box:fill-box;transform-origin:0% 100%;transition:transform .5s cubic-bezier(.22,.9,.3,1.35)}',
  '.auth-v8 .field-gembok:focus-within .gembok-lengkung{transform:rotate(-19deg)}',
  '.auth-v8 .field-gembok.terbuka .gembok-lengkung{transform:rotate(-32deg)}',
  '.auth-v8.anim-masuk-jalan .field-gembok:not(:focus-within):not(.terbuka):not(.mengunci) .gembok-lengkung{animation:gembokIntipV216 6.5s ease-in-out 7s infinite}',
  '.auth-v8.anim-masuk-jalan .eye-btn svg{animation:mataKedipV216 5.8s ease-in-out 3.2s infinite}',
  '.auth-v8.anim-masuk-jalan .bintang{animation:bintangKilauV216 3.4s ease-in-out 2.8s infinite}',
  '@media(prefers-reduced-motion:reduce){.auth-v8 .primary .ikon-kunci,.auth-v8 .logo-asli,.auth-v8 .gembok-lengkung,.auth-v8 .eye-btn svg,.auth-v8 .bintang{animation:none!important;transition:none!important}}',
].join('\n');
function cssLoginSudahBaruV216() {
  try {
    let adaKunci = false, adaAutofill = false, adaRipple = false, adaTinggiTetap = false;
    for (const lembar of document.styleSheets) {
      let aturan; try { aturan = lembar.cssRules; } catch (e) { continue; }
      if (!aturan) continue;
      for (const r of aturan) {
        const teks = (r && r.cssText) || '';
        if (teks.includes('ikon-kunci')) adaKunci = true;
        if (teks.includes('-webkit-autofill')) adaAutofill = true;
        if (teks.includes('.ripple')) adaRipple = true;
        if (teks.includes('max-height: 50px') || teks.includes('max-height:50px')) adaTinggiTetap = true;
      }
    }
    return adaKunci && adaAutofill && adaRipple && adaTinggiTetap; // v2.17 style v2.16 (tanpa tinggi tetap) tetap dapat CSS kritis
  } catch (e) { return false; }
}
function suntikCssKritisLoginV216() {
  try {
    if (document.getElementById('cssKritisLoginV216')) return;
    if (cssLoginSudahBaruV216()) return;
    const st = document.createElement('style');
    st.id = 'cssKritisLoginV216';
    st.textContent = CSS_KRITIS_LOGIN_V216;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { /* CSS style.css tetap jalur utama */ }
}
function pastikanLoginVariatifV216() {
  try {
    suntikCssKritisLoginV216();
    document.querySelectorAll('.auth-v8').forEach(shell => {
      /* Logo asli tanpa chip: lepas pembungkus chip lama,
         kelas logo-asli dipasang apa adanya. */
      const logo = shell.querySelector('.brand img');
      if (logo) {
        logo.classList.add('logo-asli');
        const bungkus = logo.parentNode;
        if (bungkus && bungkus.classList && !bungkus.classList.contains('brand')
            && bungkus.parentNode) {
          bungkus.parentNode.insertBefore(logo, bungkus);
          bungkus.parentNode.removeChild(bungkus);
        }
      }
      /* Aurora + sapuan cahaya panggung (markup lama belum ada). */
      const panggung = shell.querySelector('.panggung');
      if (panggung && !panggung.querySelector('.aurora')) {
        panggung.insertAdjacentHTML('beforeend',
          '<div class="aurora aurora-a" aria-hidden="true"></div>'
          + '<div class="aurora aurora-b" aria-hidden="true"></div>'
          + '<div class="sapu" aria-hidden="true"></div>');
      }
      /* Eyebrow: titik + bintang (isi kutipan tidak disentuh). */
      const eyebrow = shell.querySelector('.eyebrow');
      if (eyebrow && !eyebrow.querySelector('.bintang')) {
        if (!eyebrow.querySelector('.titik')) {
          eyebrow.insertAdjacentHTML('afterbegin', '<span class="titik" aria-hidden="true"></span>');
        }
        eyebrow.insertAdjacentHTML('beforeend', BINTANG_V216);
      }
      /* Field NIP: id + ikon orang berkepala + centang emas. */
      const user = shell.querySelector('#lgUser');
      if (user) {
        const field = user.closest ? user.closest('.field') : null;
        if (field) {
          if (!field.id) field.id = 'fieldUser';
          if (!field.querySelector('.ikon-orang')) field.insertAdjacentHTML('afterbegin', ORANG_V216);
          else {
            const kepala = field.querySelector('.ikon-orang circle');
            if (kepala) kepala.classList.add('orang-kepala');
          }
          if (!field.querySelector('.cek-nip')) field.insertAdjacentHTML('beforeend', CEK_NIP_V216);
        }
      }
      /* Field password (login + ganti password): kelas gembok,
         ikon gembok ber-bagian, pupil mata. */
      shell.querySelectorAll('input[type="password"]').forEach(inp => {
        const field = inp.closest ? inp.closest('.field') : null;
        if (!field) return;
        field.classList.add('field-gembok');
        if (inp.id === 'lgPass' && !field.id) field.id = 'fieldPass';
        if (!field.querySelector('.ikon-gembok')) {
          const svgLama = field.querySelector('svg');
          if (svgLama && svgLama.parentNode) svgLama.parentNode.removeChild(svgLama);
          field.insertAdjacentHTML('afterbegin', GEMBOK_V216);
        } else {
          const lengkung = field.querySelector('.ikon-gembok path');
          if (lengkung) lengkung.classList.add('gembok-lengkung');
          const badan = field.querySelector('.ikon-gembok rect');
          if (badan) badan.classList.add('gembok-badan');
          const lubang = field.querySelector('.ikon-gembok circle');
          if (lubang) lubang.classList.add('gembok-lubang');
        }
        const pupil = field.querySelector('.eye-btn circle');
        if (pupil) pupil.classList.add('pupil');
      });
      /* Lupa password: kunci kecil di depan teks existing. */
      const lupa = shell.querySelector('.lupa');
      if (lupa && !lupa.querySelector('.ikon-kunci-kecil')) {
        lupa.insertAdjacentHTML('afterbegin', KUNCI_KECIL_V216);
      }
      /* Tombol utama: kunci emas + span teks + panah. Teks
         existing dipertahankan (panah teks lama dibuang). */
      const btn = shell.querySelector('.primary');
      if (btn) btn.querySelectorAll('.ripple').forEach(r => { if (r.parentNode) r.parentNode.removeChild(r); }); // v2.17 ripple sisa tidak menempel
      if (btn && (!btn.querySelector('.ikon-kunci') || !btn.querySelector('.teks-masuk') || !btn.querySelector('.panah-masuk'))) {
        const teks = String(btn.textContent || '').replace(/→/g, '').trim()
          || (shell.id === 'changePwView' ? 'Simpan Password Baru' : 'Masuk Aplikasi');
        btn.innerHTML = KUNCI_LOGIN_V215
          + '<span class="teks-masuk">' + esc(teks) + '</span> ' + PANAH_LOGIN_V190;
      }
      /* Catatan: perisai di depan teks resmi existing. */
      const catatan = shell.querySelector('.catatan');
      if (catatan && !catatan.querySelector('.ikon-perisai')) {
        catatan.insertAdjacentHTML('afterbegin', PERISAI_V216);
      }
    });
  } catch (e) { /* penyembuh gagal tidak boleh mengganggu login */ }
}
pastikanLoginVariatifV216();
/* v2.17 — ripple klik tidak boleh menentukan ukuran tombol:
   gaya posisinya dipasang INLINE saat dibuat (absolut,
   pointer-events none) sehingga tetap di luar alur layout
   walau style.css ter-render versi lama tanpa aturan
   .ripple; ripple lama dibuang sebelum yang baru, dan
   semua ripple dibuang begitu login/ganti password selesai
   (berhasil/gagal/kosong) supaya area biru besar sesudah
   error tidak tertinggal. Tinggi tombol juga dikunci
   50px di style.css + CSS kritis. */
function bersihkanRippleAuthV217(btn) {
  try { if (btn) btn.querySelectorAll('.ripple').forEach(r => r.remove()); } catch (e) { /* abaikan */ }
}
async function login() {
  const btn = $('#loginBtn');
  const fieldUser = document.getElementById('fieldUser');
  const fieldPass = document.getElementById('fieldPass');
  // v2.15 — submit kosong: field kosong berpenanda merah +
  // gembok bergetar + kartu goyang + fokus ke yang kosong,
  // tanpa mengirim apa pun (persis preview). Isi tidak dihapus.
  const nipKosong = !$('#lgUser').value.trim();
  const passKosong = !$('#lgPass').value;
  if (nipKosong || passKosong) {
    if (fieldUser) fieldUser.classList.toggle('salah', nipKosong);
    if (fieldPass) fieldPass.classList.toggle('salah', passKosong);
    bersihkanRippleAuthV217(btn);
    goyangKartuLoginV202();
    (nipKosong ? $('#lgUser') : $('#lgPass')).focus();
    return;
  }
  if (fieldUser) fieldUser.classList.remove('salah');
  if (fieldPass) { fieldPass.classList.remove('salah'); fieldPass.classList.add('mengunci'); } // v2.15 gembok mengunci rapat selama Memeriksa
  let berhasilV215 = false;
  const teksBtn = btn ? btn.querySelector('.teks-masuk') : null;
  if (btn) { btn.disabled = true; btn.classList.add('memuat'); if (teksBtn) teksBtn.textContent = 'Memeriksa…'; else btn.textContent = 'Memeriksa…'; } // v2.13 bar memuat + v2.15 kunci berputar, ikon tetap
  try {
    // v1.13 — kolom login menerima NIP maupun Username (masa transisi);
    // server mencari berdasarkan NIP dulu, lalu Username.
    const d = await api('/api/login', { method: 'POST', timeoutMs: 15000, body: JSON.stringify({ nip: $('#lgUser').value.trim(), username: $('#lgUser').value.trim(), password: $('#lgPass').value }) });
    if (!d || !d.user) throw new Error('Login gagal — coba lagi.'); // v2.07 respons tanpa user tidak masuk start()
    berhasilV215 = true; // v2.15 gembok tetap mengunci selama overlay sesudah Masuk
    AUTH_SEQ_V207++; // v2.07 login manual membatalkan cek sesi boot yang masih berjalan
    ME = d.user;
    tandaiSesiMungkinAktifV210(true); lepasSembunyiLoginV210(); // v2.10
    if (ME.must_change_password) { tandaiMasukEksplisitV211(false); $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); putarAnimasiMasukAuthV204($('#changePwView')); } // v2.06 tanpa loading sebelum masuk aplikasi; v2.11 overlay baru sah sesudah ganti password eksplisit
    else start(true); // v2.08 overlay hanya sesudah login eksplisit
  } catch (e) { tandaiMasukEksplisitV211(false); $('#loginMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; if (fieldPass) { fieldPass.classList.remove('salah'); void fieldPass.offsetWidth; fieldPass.classList.add('salah'); } goyangKartuLoginV202(); } // v2.11 login gagal: penjaga overlay aktif lagi; v2.15 gembok bergetar merah
  finally { bersihkanRippleAuthV217(btn); if (btn) { btn.disabled = false; btn.classList.remove('memuat'); const t = btn.querySelector('.teks-masuk'); if (t) t.textContent = 'Masuk Aplikasi'; else btn.innerHTML = KUNCI_LOGIN_V215 + '<span class="teks-masuk">Masuk Aplikasi</span> ' + PANAH_LOGIN_V190; } if (fieldPass && !berhasilV215) fieldPass.classList.remove('mengunci'); }
}
// v2.02 — goyang halus kartu login saat login gagal (preview animasi
// login). Murni tampilan: pesan error + alur login tidak berubah.
// Sesudah goyang selesai kartu ditandai tanpa-anim-masuk supaya
// animasi masuk tidak terulang; reduced-motion = tidak goyang.
function goyangKartuLoginV202() { goyangKartuAuthV217('#loginView'); }
function goyangKartuAuthV217(shellSel) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const kartu = document.querySelector(shellSel + ' .kartu');
  if (!kartu) return;
  kartu.style.transform = ''; // v2.17 persis preview: tilt dilepas sebelum goyang
  kartu.classList.remove('goyang');
  void kartu.offsetWidth; /* mulai ulang goyangan pada gagal berikutnya */
  kartu.classList.add('goyang');
  kartu.addEventListener('animationend', function selesai(ev) {
    if (ev.animationName !== 'goyangV202') return;
    kartu.classList.remove('goyang');
    kartu.classList.add('tanpa-anim-masuk');
    kartu.removeEventListener('animationend', selesai);
  });
}
const EYE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle class="pupil" cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle class="pupil" cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
function togglePw(id, btn) {
  const inp = document.getElementById(id);
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  btn.innerHTML = show ? EYE_OFF_SVG : EYE_SVG;
  btn.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
  // v2.15 — mata emas saat isi tampil + animasi balik + gembok
  // membuka lebih lebar (kelas terbuka di field pembungkus).
  btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  btn.classList.remove('balik'); void btn.offsetWidth; btn.classList.add('balik');
  const field = inp.closest ? inp.closest('.field') : null;
  if (field) field.classList.toggle('terbuka', show);
  inp.focus(); // v2.17 persis preview: fokus kembali ke isian password
}
/* v2.15 — animasi login variatif (preview disetujui Fayhsa),
   murni tampilan: denyut ketikan gembok/orang, centang emas NIP
   (>= 4 karakter), penanda salah lepas saat mengetik, ripple
   tombol Masuk, tilt kaca tipis desktop. Tanpa timer/gerbang
   yang menahan form; isian bisa diklik selama animasi masuk;
   reduced-motion = tanpa ripple/tilt (CSS mematikan sisanya).
   Keadaan awal disinkron dari isi autofill tanpa menganggapnya
   ketikan asli (bendera putar ulang v2.14 tidak disentuh). */
function pasangAnimasiLoginV215() {
  try {
    const diam = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timerKetik = new WeakMap();
    const denyutKetik = (field) => {
      if (!field || diam) return;
      field.classList.remove('ketik'); void field.offsetWidth; field.classList.add('ketik');
      clearTimeout(timerKetik.get(field));
      timerKetik.set(field, setTimeout(() => field.classList.remove('ketik'), 420));
    };
    const user = document.getElementById('lgUser');
    const fieldUser = document.getElementById('fieldUser');
    const sinkronUser = () => {
      if (user && fieldUser) fieldUser.classList.toggle('terisi', user.value.trim().length >= 4);
    };
    if (user && fieldUser) {
      sinkronUser();
      user.addEventListener('input', () => { fieldUser.classList.remove('salah'); sinkronUser(); denyutKetik(fieldUser); });
      user.addEventListener('change', sinkronUser);
    }
    document.querySelectorAll('.auth-v8 .field-gembok').forEach(field => {
      const inp = field.querySelector('input');
      if (!inp) return;
      const sinkron = () => field.classList.toggle('terisi', inp.value.length > 0);
      sinkron();
      inp.addEventListener('input', () => { field.classList.remove('salah'); sinkron(); denyutKetik(field); });
      inp.addEventListener('change', sinkron);
    });
    if (diam) return;
    document.querySelectorAll('.auth-v8 .primary').forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        if (btn.disabled) return;
        bersihkanRippleAuthV217(btn);
        const r = btn.getBoundingClientRect();
        const rip = document.createElement('span');
        rip.className = 'ripple';
        const ukuran = Math.max(r.width, r.height) * 2.2;
        /* v2.17 gaya inline absolut: ripple tidak pernah jadi
           item layout tombol, apa pun versi CSS ter-render. */
        rip.style.position = 'absolute';
        rip.style.pointerEvents = 'none';
        rip.style.borderRadius = '50%';
        rip.style.flex = 'none';
        rip.style.background = 'radial-gradient(circle,rgba(255,255,255,.55),rgba(255,255,255,0) 70%)';
        rip.style.transform = 'translate(-50%,-50%) scale(0)';
        rip.style.width = ukuran + 'px'; rip.style.height = ukuran + 'px';
        rip.style.left = (e.clientX - r.left) + 'px'; rip.style.top = (e.clientY - r.top) + 'px';
        btn.appendChild(rip);
        requestAnimationFrame(() => rip.classList.add('jalan'));
        rip.addEventListener('animationend', () => rip.remove());
        setTimeout(() => rip.remove(), 700);
      });
    });
    document.querySelectorAll('.auth-v8 .kartu').forEach(kartu => { // v2.17 tilt login + ganti password
    if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      let rafTilt = null;
      kartu.addEventListener('pointermove', (e) => {
        if (kartu.classList.contains('goyang')) return;
        const r = kartu.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        if (rafTilt) cancelAnimationFrame(rafTilt);
        rafTilt = requestAnimationFrame(() => {
          kartu.style.transform = 'perspective(1100px) rotateY(' + (px * 3.2).toFixed(2) + 'deg) rotateX(' + (-py * 2.6).toFixed(2) + 'deg) translateY(-2px)';
        });
      });
      kartu.addEventListener('pointerleave', () => {
        if (rafTilt) cancelAnimationFrame(rafTilt);
        kartu.style.transition = 'transform .5s ease, box-shadow .35s ease';
        kartu.style.transform = '';
        setTimeout(() => { kartu.style.transition = ''; }, 520);
      });
    }
    });
  } catch (e) { /* animasi gagal tidak boleh mengganggu login */ }
}
pasangAnimasiLoginV215();
async function changePw() {
  if (!ME) { sesiBerakhirKeLogin('Sesi berakhir — silakan login ulang'); return; } // v2.07
  const btn = document.querySelector('#changePwView .primary');
  const fields = ['pwLama', 'pwBaru', 'pwBaru2'].map(id => {
    const inp = document.getElementById(id);
    return inp && inp.closest ? inp.closest('.field') : null;
  });
  const baru = $('#pwBaru').value, ulang = $('#pwBaru2').value;
  // v2.17 — kosong/tidak sama: penanda salah + goyang kartu +
  // ripple dibuang, sama seperti login; tombol tidak berubah ukuran.
  const kosong = [!$('#pwLama').value, !baru, !ulang];
  if (kosong.some(Boolean) || baru !== ulang) {
    fields.forEach((f, i) => { if (f) f.classList.toggle('salah', kosong[i] || (i > 0 && baru !== ulang)); });
    bersihkanRippleAuthV217(btn);
    $('#pwMsg').innerHTML = '<div class="alert">'
      + (kosong.some(Boolean) ? 'Isi password lama, password baru, dan ulangannya.' : 'Password baru dan ulangannya tidak sama.')
      + '</div>';
    goyangKartuAuthV217('#changePwView');
    return;
  }
  fields.forEach(f => { if (f) { f.classList.remove('salah'); f.classList.add('mengunci'); } });
  const teksBtn = btn ? btn.querySelector('.teks-masuk') : null;
  if (btn) { btn.disabled = true; btn.classList.add('memuat'); if (teksBtn) teksBtn.textContent = 'Menyimpan…'; }
  try {
    await api('/api/change-password', { method: 'POST', timeoutMs: 15000, body: JSON.stringify({ lama: $('#pwLama').value, baru }) });
    AUTH_SEQ_V207++; // v2.07
    ME.must_change_password = false; $('#changePwView').classList.add('hidden'); start(true); // v2.08 masuk aplikasi sesudah ganti password = sesudah login
    toast('Password berhasil diganti. Selamat datang, ' + ME.nama + '!');
  } catch (e) { tandaiMasukEksplisitV211(false); $('#pwMsg').innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; fields.forEach(f => { if (f) { f.classList.remove('salah'); void f.offsetWidth; f.classList.add('salah'); } }); goyangKartuAuthV217('#changePwView'); } // v2.11 + v2.17 gembok bergetar merah
  finally { bersihkanRippleAuthV217(btn); if (btn) { btn.disabled = false; btn.classList.remove('memuat'); const t = btn.querySelector('.teks-masuk'); if (t) t.textContent = 'Simpan Password Baru'; } fields.forEach(f => { if (f) f.classList.remove('mengunci'); }); }
}
async function logout() {
  AUTH_SEQ_V207++; // v2.07
  tandaiMasukEksplisitV211(false); // v2.11
  tandaiSesiMungkinAktifV210(false); // v2.10 sesudah reload form login tampil langsung
  try { hideLoadingOverlay(true); } catch (e) { /* overlay dilepas reload di bawah */ }
  // v2.07 — logout tidak menggantung selamanya bila fetch
  // menggantung: tunggu maks 3 detik, lalu reload apa pun hasilnya.
  try {
    await Promise.race([
      fetch('/api/logout', { method: 'POST' }).catch(() => {}),
      new Promise(selesai => setTimeout(selesai, 3000)),
    ]);
  } catch (e) {}
  ME = null;
  try { history.replaceState(null, '', '#/'); } catch (e) {}
  location.reload();
}
/* ---------- v1.22 — dropdown badge user (klarifikasi 09:12 WIB) ---------- */
// Klik .user-chip (topbar) → menu Profil/Logout. Tutup saat klik di luar
// atau tekan Escape. Tombol 'Keluar' di sidebar DIPERTAHANKAN (keputusan
// fase 2: dua titik masuk logout — sidebar selalu terlihat di desktop,
// dropdown terjangkau di HP saat sidebar tersembunyi di balik hamburger).
function toggleUserMenu(ev, paksa) {
  const dd = document.getElementById('userDropdown'), btn = document.getElementById('userChipBtn');
  if (!dd || !btn) return;
  const buka = paksa !== undefined ? paksa : dd.classList.contains('hidden');
  dd.classList.toggle('hidden', !buka);
  btn.setAttribute('aria-expanded', String(buka));
  if (ev) ev.stopPropagation();
}
document.addEventListener('click', (e) => {
  const dd = document.getElementById('userDropdown');
  if (dd && !dd.classList.contains('hidden') && !e.target.closest('.user-menu')) toggleUserMenu(null, false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { const dd = document.getElementById('userDropdown'); if (dd && !dd.classList.contains('hidden')) toggleUserMenu(null, false); }
});
// v1.64 — Profil Saya: foto profil + data kontak yang bisa diubah
// sendiri (nomor HP, email, email Google, alamat domisili); data
// kepegawaian baca-saja (diubah Admin TU). Gerbang sesungguhnya di
// server (/api/profil hanya akun login). v1.88 — berlaku juga untuk
// Admin TU: dropdown badge user + modal ini tanpa gerbang peran,
// Admin TU mengubah kontak/foto dirinya di sini; data kepegawaian
// dirinya tetap lewat Manajemen User.
async function openProfilModal() {
  toggleUserMenu(null, false);
  try {
    const d = await api('/api/profil');
    if (d && d.user) { ME = { ...ME, ...d.user }; pasangAvatarSaya(); }
  } catch (e) { /* pakai data sesi yang sudah ada */ }
  renderProfilModal();
}
function renderProfilModal() {
  const m = ME || {};
  const fotoBesar = m.foto_url
    ? `<img class="avatar lg avatar-foto" src="${esc(m.foto_url)}" alt="Foto ${esc(m.nama || 'saya')}" title="Klik untuk pratinjau" style="cursor:pointer" data-preview-url="/api/profil/foto" data-preview-judul="Foto Profil" data-preview-nama="Foto Profil.jpg">` // v1.84
    : `<div class="avatar lg ${avClass(m.nama)}">${initials(m.nama)}</div>`;
  openModal('Profil Saya',
    `<div class="profile-head" style="margin-bottom:12px">
      <div>${fotoBesar}</div>
      <div class="grow"><h2 style="margin:0">${esc(m.nama || '-')}</h2>
        <div class="meta">${esc(m.peran_label || m.peran || '-')}${m.seksi ? ' • ' + esc(seksiLabel(m.seksi)) : ''}</div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
          <label class="ghost sm" style="cursor:pointer;display:inline-flex;align-items:center;padding:6px 12px;border:1px solid var(--line);border-radius:999px">${m.foto_url ? 'Ganti Foto' : 'Unggah Foto'}<input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" onchange="unggahFotoProfil(this)"></label>
          ${m.foto_url ? '<button type="button" class="ghost sm" onclick="hapusFotoProfil()">Hapus Foto</button>' : ''}
        </div>
        <div class="muted small" style="margin-top:6px">Gambar JPG/PNG/WebP — sesudah dipilih bisa digeser &amp; zoom di lingkaran sebelum disimpan.</div>
      </div>
    </div>
    <dl class="kv">
      <dt>Nama</dt><dd><b>${esc(m.nama || '-')}</b></dd>
      <dt>NIP</dt><dd>${esc(m.nip || '-')}</dd>
      <dt>Peran</dt><dd>${esc(m.peran_label || m.peran || '-')}</dd>
      <dt>Seksi</dt><dd>${esc(seksiLabel(m.seksi) || '-')}</dd>
      ${m.jabatan_fungsional_label && m.jabatan_fungsional_label !== m.jabatan ? `<dt>Jabatan fungsional</dt><dd>${esc(m.jabatan_fungsional_label)}</dd>` : ''}
      ${m.pangkat_golongan ? `<dt>Pangkat/Golongan</dt><dd>${esc(m.pangkat_golongan)}</dd>` : ''}
      ${m.jabatan ? `<dt>Jabatan</dt><dd>${esc(m.jabatan)}</dd>` : ''}
      ${m.bagian ? `<dt>Bagian</dt><dd>${esc(m.bagian)}</dd>` : ''}
    </dl>
    <p class="muted small">${m.peran === 'ADMIN_TU' ? 'Data kepegawaian di atas diubah lewat Manajemen User bila perlu diperbaiki.' : 'Data kepegawaian di atas diubah oleh Admin TU bila perlu diperbaiki.'}</p>
    <div class="divider"></div>
    <h3>Data Kontak Saya</h3>
    <form id="profilKontakForm" onsubmit="event.preventDefault(); submitProfilKontak();">
      <div class="form-grid">
        <div><label>Nomor HP (WhatsApp)</label><input id="mProfilNoTelp" type="tel" inputmode="tel" autocomplete="tel" data-no-hp placeholder="cth: 081234567890" value="${esc(m.no_telp || '')}"></div>
        <div><label>Email</label><input id="mProfilEmail" type="email" autocomplete="email" placeholder="cth: nama@contoh.com" value="${esc(m.email || '')}"></div>
        <div><label>Email Google (draft sprint)</label><input id="mProfilEmailGoogle" type="email" placeholder="cth: nama@gmail.com" value="${esc(m.email_google || '')}"></div>
        <div><label>Alamat domisili</label><input id="mProfilAlamat" autocomplete="street-address" placeholder="Alamat tempat tinggal saat ini" value="${esc(m.alamat || '')}"></div>
      </div>
      <div id="profilKontakMsg"></div>
      <div style="margin-top:10px"><button type="submit" class="primary">Simpan Data Kontak</button></div>
    </form>
    <div class="divider"></div>
    <h3>Spesimen Tanda Tangan</h3>
    <p class="muted small">Gambar tanda tangan Anda sekali di sini — spesimen ini yang tertempel di posisi tanda tangan Anda pada dokumen Monalisa (antara lain Berita Acara &amp; rekap absensi Sidang TPP, Orientasi &amp; Kartu Pembimbingan, surat tugas, dan laporan cetak), jadi tidak perlu tanda tangan ulang di tiap dokumen/sidang. Hanya Anda yang bisa membuat, mengganti, dan menghapus spesimen Anda.</p>
    ${m.spesimen_ttd_url ? `<div class="spesimen-preview"><img src="${esc(m.spesimen_ttd_url)}" alt="Spesimen tanda tangan ${esc(m.nama || 'saya')}"></div>
    <p class="muted small">Spesimen tersimpan tampil di atas. Untuk mengganti, gambar yang baru di kotak bawah lalu Simpan Spesimen.</p>`
      : '<p class="muted small">Belum ada spesimen tersimpan — ruang tanda tangan pada dokumen masih kosong sampai Anda menyimpannya di sini.</p>'}
    <div class="spesimen-wrap" style="touch-action:none;overscroll-behavior:none"><canvas id="spesimenCanvas" class="spesimen-canvas" width="640" height="220" style="touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none" aria-label="Kotak menggambar spesimen tanda tangan"></canvas></div>
    <div id="spesimenMsg"></div>
    <p class="btn-row" style="margin-top:8px">
      <button type="button" class="ghost sm" onclick="bersihkanCanvasSpesimen()">Bersihkan</button>
      <button type="button" class="primary sm" id="spesimenSimpanBtn" onclick="simpanSpesimenTtd()">Simpan Spesimen</button>
      ${m.spesimen_ttd_url ? '<button type="button" class="ghost sm" onclick="hapusSpesimenTtd()">Hapus Spesimen</button>' : ''}
      <span class="muted small">Gambar dengan jari/mouse di kotak putih di atas.</span>
    </p>
    <div class="divider"></div>
    <h3>Ganti Password</h3>
    <form id="profilPwForm" onsubmit="event.preventDefault(); submitProfilPw();">
      <label>Password lama <span class="req">*</span></label><input id="mProfilPwLama" type="password" autocomplete="current-password" required>
      <label>Password baru <span class="req">*</span> <span class="muted">(min. 6 karakter)</span></label><input id="mProfilPwBaru" type="password" autocomplete="new-password" required>
      <label>Ulangi password baru <span class="req">*</span></label><input id="mProfilPwBaru2" type="password" autocomplete="new-password" required>
      <div id="profilPwMsg"></div>
      <div style="margin-top:10px"><button type="submit" class="primary">Simpan Password Baru</button></div>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button>`);
  pasangCanvasSpesimenV208();
}
// v2.08 (+v2.18 anti-scroll sentuh) — canvas spesimen tanda tangan Profil Saya: transparan
// (tanpa latar putih di hasil PNG), pointer jari+mouse, hasil
// dipangkas ke kotak goresan + bantalan supaya tertempel pas
// di posisi tanda tangan dokumen. Simpan/ganti/hapus hanya
// akun login sendiri (gerbang server /api/profil/spesimen-ttd).
function pasangCanvasSpesimenV208() {
  const cv = document.getElementById('spesimenCanvas');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = '#0B1F3A'; ctx.lineWidth = 3;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  cv.dataset.berisi = '';
  // v2.18 — halaman/modal TIDAK boleh ikut scroll saat jari
  // menggambar (laporan Fayhsa 19 Des 2026, HP sentuh). Akar:
  // touch-action:none dulu hanya ada di style.css, jadi
  // campuran CSS lama/cache membuat browser mengambil alih
  // geseran jari jadi scroll dan pointercancel memutus
  // goresan. Kini berlapis dan tidak tergantung versi CSS:
  // (1) style inline di markup + ditegaskan lagi di sini,
  // (2) touchstart/touchmove preventDefault passive:false
  // untuk browser/WebView yang mengabaikan touch-action,
  // (3) pointer capture supaya goresan tetap milik canvas,
  // (4) scroll modal dikunci selama satu goresan dan posisi
  // scroll dipulihkan, overscroll tidak merambat ke halaman.
  cv.style.touchAction = 'none';
  cv.style.overscrollBehavior = 'none';
  cv.style.userSelect = 'none';
  cv.style.webkitUserSelect = 'none';
  cv.style.webkitTouchCallout = 'none';
  const pembungkus = cv.parentElement;
  if (pembungkus) {
    pembungkus.style.touchAction = 'none';
    pembungkus.style.overscrollBehavior = 'none';
  }
  const modal = cv.closest ? cv.closest('.modal') : null;
  let menggambar = false, terakhir = null, pointerAktif = null;
  let scrollModalAwal = null;
  const kunciScroll = () => {
    if (!modal) return;
    scrollModalAwal = modal.scrollTop;
    modal.classList.add('spesimen-menggambar');
    modal.style.overflowY = 'hidden';
    modal.style.overscrollBehavior = 'none';
  };
  const lepasScroll = () => {
    if (!modal) return;
    modal.classList.remove('spesimen-menggambar');
    modal.style.overflowY = '';
    modal.style.overscrollBehavior = '';
    if (scrollModalAwal != null && modal.scrollTop !== scrollModalAwal) {
      modal.scrollTop = scrollModalAwal;
    }
    scrollModalAwal = null;
  };
  const posisi = (e) => {
    // Rect dibaca ulang tiap event: koordinat tetap benar
    // walau halaman/modal ter-scroll atau ter-zoom.
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * cv.width / r.width;
    const y = (e.clientY - r.top) * cv.height / r.height;
    return { x: Math.min(cv.width, Math.max(0, x)),
      y: Math.min(cv.height, Math.max(0, y)) };
  };
  const goresKe = (p) => {
    ctx.beginPath(); ctx.moveTo(terakhir.x, terakhir.y);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    terakhir = p; cv.dataset.berisi = '1';
  };
  const cegahScrollSentuh = (e) => { if (e.cancelable) e.preventDefault(); };
  cv.addEventListener('touchstart', cegahScrollSentuh, { passive: false });
  cv.addEventListener('touchmove', cegahScrollSentuh, { passive: false });
  cv.addEventListener('gesturestart', cegahScrollSentuh, { passive: false });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    if (menggambar) return; // jari kedua tidak melompatkan garis
    e.preventDefault();
    menggambar = true; pointerAktif = e.pointerId; terakhir = posisi(e);
    kunciScroll();
    if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ } }
    // Titik awal: ketukan singkat tetap meninggalkan goresan.
    ctx.beginPath(); ctx.moveTo(terakhir.x, terakhir.y);
    ctx.lineTo(terakhir.x + 0.1, terakhir.y + 0.1); ctx.stroke();
    cv.dataset.berisi = '1';
  }, { passive: false });
  cv.addEventListener('pointermove', (e) => {
    if (!menggambar || e.pointerId !== pointerAktif) return;
    e.preventDefault();
    // Titik-titik antara (coalesced) membuat goresan mulus
    // walau jari bergerak cepat.
    const titik = (e.getCoalescedEvents && e.getCoalescedEvents().length)
      ? e.getCoalescedEvents() : [e];
    titik.forEach((ev) => goresKe(posisi(ev)));
  }, { passive: false });
  const berhenti = (e) => {
    if (e && pointerAktif != null && e.pointerId !== pointerAktif) return;
    if (e) e.preventDefault();
    if (cv.releasePointerCapture && pointerAktif != null) {
      try { cv.releasePointerCapture(pointerAktif); } catch (err) { /* abaikan */ }
    }
    menggambar = false; terakhir = null; pointerAktif = null;
    lepasScroll();
  };
  cv.addEventListener('pointerup', berhenti, { passive: false });
  cv.addEventListener('pointercancel', berhenti, { passive: false });
}
function bersihkanCanvasSpesimen() {
  const cv = document.getElementById('spesimenCanvas');
  if (!cv || !cv.getContext) return;
  cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  cv.dataset.berisi = '';
  const msg = $('#spesimenMsg'); if (msg) msg.innerHTML = '';
}
function pngSpesimenTerpangkasV208(cv) {
  const ctx = cv.getContext('2d');
  const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
  let minX = cv.width, minY = cv.height, maksX = -1, maksY = -1;
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      if (data[(y * cv.width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x; if (x > maksX) maksX = x;
        if (y < minY) minY = y; if (y > maksY) maksY = y;
      }
    }
  }
  if (maksX < 0) return null;
  const pad = 12;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maksX = Math.min(cv.width - 1, maksX + pad);
  maksY = Math.min(cv.height - 1, maksY + pad);
  const hasil = document.createElement('canvas');
  hasil.width = maksX - minX + 1; hasil.height = maksY - minY + 1;
  hasil.getContext('2d').drawImage(cv, minX, minY, hasil.width, hasil.height,
    0, 0, hasil.width, hasil.height);
  return hasil.toDataURL('image/png');
}
async function simpanSpesimenTtd() {
  const cv = document.getElementById('spesimenCanvas');
  const msg = $('#spesimenMsg');
  if (!cv || !cv.dataset.berisi) {
    if (msg) msg.innerHTML = '<div class="alert">Gambar tanda tangan Anda dulu di kotak yang tersedia.</div>';
    return;
  }
  const png = pngSpesimenTerpangkasV208(cv);
  if (!png) {
    if (msg) msg.innerHTML = '<div class="alert">Gambar tanda tangan Anda dulu di kotak yang tersedia.</div>';
    return;
  }
  const btn = document.getElementById('spesimenSimpanBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }
  try {
    const d = await api('/api/profil/spesimen-ttd',
      { method: 'PUT', body: JSON.stringify({ tanda_tangan: png }) });
    if (d && d.user) ME = { ...ME, ...d.user };
    renderProfilModal();
    const msg2 = $('#spesimenMsg');
    if (msg2) msg2.innerHTML = '<div class="ok">Spesimen tanda tangan tersimpan — mulai sekarang tertempel di dokumen Anda.</div>';
    toast('Spesimen tanda tangan tersimpan.');
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Spesimen'; }
    if (msg) msg.innerHTML = '<div class="alert">' + esc(e.message) + '</div>';
  }
}
async function hapusSpesimenTtd() {
  if (!confirm('Hapus spesimen tanda tangan Anda? Dokumen berikutnya kembali beruang tanda tangan kosong sampai Anda membuat spesimen baru.')) return;
  try {
    const d = await api('/api/profil/spesimen-ttd', { method: 'DELETE' });
    if (d && d.user) ME = { ...ME, ...d.user };
    renderProfilModal();
    toast('Spesimen tanda tangan dihapus.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitProfilKontak() {
  const msg = $('#profilKontakMsg');
  try {
    const d = await api('/api/profil', { method: 'PUT', body: JSON.stringify({
      no_telp: $('#mProfilNoTelp').value.trim(),
      email: $('#mProfilEmail').value.trim(),
      email_google: $('#mProfilEmailGoogle').value.trim(),
      alamat: $('#mProfilAlamat').value.trim(),
    }) });
    if (d && d.user) ME = { ...ME, ...d.user };
    pasangAvatarSaya();
    renderProfilModal();
    const msg2 = $('#profilKontakMsg');
    if (msg2) msg2.innerHTML = '<div class="ok">Data kontak tersimpan.</div>';
    toast('Data kontak tersimpan.');
  } catch (e) { if (msg) msg.innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
// v1.65+v2.19 — SATU editor crop foto (Fayhsa 15 Des 2026 foto
// profil; 19 Des 2026 "unggah foto klien bisa diatur seperti
// foto profil crop geser zoom"): gambar lebar/besar bisa
// digeser (sentuh + mouse, tombol panah juga) dan di-zoom di
// pratinjau lingkaran sebelum disimpan; hasil yang diunggah
// persegi 512×512 dari canvas ke endpoint foto existing target
// (foto profil /api/profil/foto, foto klien /api/klien/:id/foto
// bergerbang server existing — hak tidak dilonggarkan). Semua
// pintu unggah foto klien lewat editor yang sama ini, tidak ada
// editor kedua. Batal/X/Escape tidak mengunggah apa pun — foto
// lama utuh. Asal JPG/PNG/WebP maks 15 MB (hasil crop jauh di
// bawah batas server 5 MB, tetap diperiksa sebelum unggah);
// ringan di HP: satu gambar, canvas kecil, tanpa library.
const FOTO_PROFIL_MAKS_ASAL = 15 * 1024 * 1024;
const FOTO_PROFIL_MAKS_HASIL = 5 * 1024 * 1024;
let CROP_FOTO = null;
function bersihkanCropFoto() {
  if (!CROP_FOTO) return;
  if (CROP_FOTO.url) URL.revokeObjectURL(CROP_FOTO.url);
  if (CROP_FOTO.bitmap && CROP_FOTO.bitmap.close) { try { CROP_FOTO.bitmap.close(); } catch (e) { /* abaikan */ } }
  CROP_FOTO = null;
}
function unggahFotoProfil(input) {
  return bukaEditorCropFoto(input, { jenis: 'profil' });
}
async function bukaEditorCropFoto(input, target) {
  const f = input && input.files && input.files[0];
  if (input) input.value = '';
  if (!f) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
    toast('Foto harus gambar JPG, PNG, atau WebP.', 'err'); return;
  }
  if (f.size > FOTO_PROFIL_MAKS_ASAL) {
    toast('Gambar terlalu besar (maks 15 MB). Pilih gambar lain.', 'err'); return;
  }
  let sumber = null, bitmap = null, url = null;
  try {
    // createImageBitmap menghormati orientasi foto HP (EXIF).
    if (window.createImageBitmap) {
      try { bitmap = await createImageBitmap(f, { imageOrientation: 'from-image' }); sumber = bitmap; }
      catch (e) { bitmap = null; }
    }
    url = URL.createObjectURL(f);
    if (!sumber) {
      sumber = await new Promise((selesai, gagal) => {
        const img = new Image();
        img.onload = () => selesai(img);
        img.onerror = gagal;
        img.src = url;
      });
    }
  } catch (e) {
    if (url) URL.revokeObjectURL(url);
    toast('Gambar tidak bisa dibaca. Pilih gambar JPG/PNG/WebP lain.', 'err');
    return;
  }
  const w = sumber.naturalWidth || sumber.width, h = sumber.naturalHeight || sumber.height;
  if (!w || !h) {
    if (url) URL.revokeObjectURL(url);
    toast('Gambar tidak bisa dibaca. Pilih gambar JPG/PNG/WebP lain.', 'err');
    return;
  }
  bersihkanCropFoto();
  const untukKlien = target && target.jenis === 'klien';
  CROP_FOTO = { sumber, bitmap, url, w, h, zoom: 1, x: 0, y: 0, seret: null, menyimpan: false, skala: 1, sisi: 280,
    target: untukKlien ? { jenis: 'klien', kid: target.kid } : { jenis: 'profil' } };
  openModal(untukKlien ? 'Atur Foto Klien' : 'Atur Foto Profil',
    `<p class="muted small" style="margin-top:0">Geser gambar untuk mengatur posisi di tengah lingkaran, atur zoom bila gambar terlalu besar atau lebar. Hasil yang disimpan persegi.</p>
    <div class="crop-wrap">
      <div class="crop-lingkaran" id="cropLingkaran" style="touch-action:none;overscroll-behavior:none" tabindex="0" role="img" aria-label="Pratinjau ${untukKlien ? 'foto klien' : 'foto profil'} berbentuk lingkaran. Seret untuk menggeser gambar, atau pakai tombol panah.">
        <img id="cropGambar" alt="Pratinjau ${untukKlien ? 'foto klien' : 'foto profil'}" draggable="false">
      </div>
    </div>
    <div class="crop-zoom">
      <label for="cropZoom">Zoom</label>
      <input id="cropZoom" type="range" min="100" max="300" step="1" value="100" oninput="aturZoomCropFoto(this.value)">
      <button type="button" class="ghost sm" onclick="tengahCropFoto()">Tengah</button>
    </div>
    <div id="cropFotoMsg"></div>`,
    `<button class="ghost" onclick="batalCropFoto()">Batal</button><button class="primary" id="cropSimpanBtn" onclick="simpanCropFoto()">Simpan Foto</button>`);
  pasangCropFoto();
}
function pasangCropFoto() {
  const el = document.getElementById('cropLingkaran');
  const img = document.getElementById('cropGambar');
  if (!el || !img || !CROP_FOTO) return;
  img.src = CROP_FOTO.url;
  // v2.18 — pola anti-scroll yang sama seperti canvas
  // spesimen: seret foto di HP tidak boleh menggeser modal.
  el.style.touchAction = 'none';
  el.style.overscrollBehavior = 'none';
  const cegahScrollCrop = (e) => { if (e.cancelable) e.preventDefault(); };
  el.addEventListener('touchstart', cegahScrollCrop, { passive: false });
  el.addEventListener('touchmove', cegahScrollCrop, { passive: false });
  el.addEventListener('gesturestart', cegahScrollCrop, { passive: false }); // zoom jari tidak memicu zoom halaman
  el.addEventListener('pointerdown', (e) => {
    if (!CROP_FOTO) return;
    CROP_FOTO.seret = { id: e.pointerId, px: e.clientX, py: e.clientY, x0: CROP_FOTO.x, y0: CROP_FOTO.y };
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
    el.classList.add('menyeret');
    // v2.19 — kunci scroll modal selama satu seretan (pola
    // canvas spesimen v2.18), pulihkan saat lepas.
    const modalCrop = el.closest('.modal');
    if (modalCrop) {
      CROP_FOTO.scrollModalAwal = modalCrop.scrollTop;
      modalCrop.style.overflowY = 'hidden';
      modalCrop.style.overscrollBehavior = 'none';
    }
    e.preventDefault();
  }, { passive: false });
  el.addEventListener('pointermove', (e) => {
    const s = CROP_FOTO && CROP_FOTO.seret;
    if (!s || s.id !== e.pointerId) return;
    CROP_FOTO.x = s.x0 + (e.clientX - s.px);
    CROP_FOTO.y = s.y0 + (e.clientY - s.py);
    renderCropFoto();
    e.preventDefault();
  }, { passive: false });
  const lepas = (e) => {
    if (CROP_FOTO && CROP_FOTO.seret && CROP_FOTO.seret.id === e.pointerId) CROP_FOTO.seret = null;
    el.classList.remove('menyeret');
    const modalCrop = el.closest('.modal');
    if (modalCrop) {
      modalCrop.style.overflowY = '';
      modalCrop.style.overscrollBehavior = '';
      if (CROP_FOTO && CROP_FOTO.scrollModalAwal != null) modalCrop.scrollTop = CROP_FOTO.scrollModalAwal;
    }
  };
  el.addEventListener('pointerup', lepas);
  el.addEventListener('pointercancel', lepas);
  el.addEventListener('keydown', (e) => {
    if (!CROP_FOTO) return;
    const langkah = e.shiftKey ? 16 : 4;
    if (e.key === 'ArrowLeft') CROP_FOTO.x -= langkah;
    else if (e.key === 'ArrowRight') CROP_FOTO.x += langkah;
    else if (e.key === 'ArrowUp') CROP_FOTO.y -= langkah;
    else if (e.key === 'ArrowDown') CROP_FOTO.y += langkah;
    else return;
    e.preventDefault();
    renderCropFoto();
  });
  renderCropFoto();
  requestAnimationFrame(renderCropFoto);
}
function renderCropFoto() {
  const el = document.getElementById('cropLingkaran');
  const img = document.getElementById('cropGambar');
  if (!el || !img || !CROP_FOTO) return;
  const sisi = el.clientWidth || 280;
  // Skala dasar "cover": sisi terkecil gambar menutup lingkaran,
  // zoom memperbesar dari situ; geser dijepit supaya lingkaran
  // selalu tertutup gambar (tidak ada celah kosong).
  const skala = (sisi / Math.min(CROP_FOTO.w, CROP_FOTO.h)) * CROP_FOTO.zoom;
  const dispW = CROP_FOTO.w * skala, dispH = CROP_FOTO.h * skala;
  const maksX = Math.max(0, (dispW - sisi) / 2), maksY = Math.max(0, (dispH - sisi) / 2);
  CROP_FOTO.x = Math.min(maksX, Math.max(-maksX, CROP_FOTO.x));
  CROP_FOTO.y = Math.min(maksY, Math.max(-maksY, CROP_FOTO.y));
  CROP_FOTO.skala = skala;
  CROP_FOTO.sisi = sisi;
  img.style.width = dispW + 'px';
  img.style.height = dispH + 'px';
  img.style.left = ((sisi - dispW) / 2 + CROP_FOTO.x) + 'px';
  img.style.top = ((sisi - dispH) / 2 + CROP_FOTO.y) + 'px';
}
function aturZoomCropFoto(nilai) {
  if (!CROP_FOTO) return;
  CROP_FOTO.zoom = Math.min(3, Math.max(1, (Number(nilai) || 100) / 100));
  renderCropFoto();
}
function tengahCropFoto() {
  if (!CROP_FOTO) return;
  CROP_FOTO.x = 0; CROP_FOTO.y = 0;
  renderCropFoto();
}
function batalCropFoto() {
  // Batal tidak mengunggah apa pun — foto lama (profil/klien) utuh.
  const untukKlien = CROP_FOTO && CROP_FOTO.target && CROP_FOTO.target.jenis === 'klien';
  bersihkanCropFoto();
  if (untukKlien) closeModal(); // kembali ke Profil Klien 360
  else renderProfilModal();
}
async function simpanCropFoto() {
  if (!CROP_FOTO || CROP_FOTO.menyimpan) return;
  const btn = document.getElementById('cropSimpanBtn');
  const msg = document.getElementById('cropFotoMsg');
  CROP_FOTO.menyimpan = true;
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }
  try {
    renderCropFoto();
    const { sumber, w, h, skala, sisi, x, y } = CROP_FOTO;
    const dispW = w * skala, dispH = h * skala;
    // Kotak persegi yang terlihat di lingkaran -> koordinat gambar asal.
    const sx = ((dispW - sisi) / 2 - x) / skala;
    const sy = ((dispH - sisi) / 2 - y) / skala;
    const sw = sisi / skala;
    const kanvas = document.createElement('canvas');
    kanvas.width = 512; kanvas.height = 512;
    const ctx = kanvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(sumber, sx, sy, sw, sw, 0, 0, 512, 512);
    const blob = await new Promise((selesai) => kanvas.toBlob(selesai, 'image/jpeg', 0.92));
    if (!blob) throw new Error('Hasil crop gagal dibuat. Coba lagi.');
    if (blob.size > FOTO_PROFIL_MAKS_HASIL) throw new Error('Hasil crop terlalu besar (maks 5 MB). Kecilkan zoom lalu coba lagi.');
    const target = CROP_FOTO.target || { jenis: 'profil' };
    const fd = new FormData();
    let r;
    if (target.jenis === 'klien') {
      // Nama berkas generik — nama file mentah tidak tampil;
      // server menyimpan terklasifikasi uploads/klien/<id>/.
      fd.append('file', blob, 'foto-klien.jpg');
      r = await fetch('/api/klien/' + target.kid + '/foto', { method: 'POST', body: fd });
    } else {
      fd.append('file', blob, 'foto-profil.jpg');
      r = await fetch('/api/profil/foto', { method: 'POST', body: fd });
    }
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(t.error || 'Foto gagal diunggah');
    if (t.user) ME = { ...ME, ...t.user };
    bersihkanCropFoto();
    if (target.jenis === 'klien') {
      closeModal();
      toast('Foto klien tersimpan.');
      await profil(target.kid); // avatar Profil 360/daftar segar
    } else {
      pasangAvatarSaya();
      renderProfilModal();
      toast('Foto profil tersimpan.');
    }
  } catch (e) {
    if (CROP_FOTO) CROP_FOTO.menyimpan = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Foto'; }
    if (msg) msg.innerHTML = '<div class="alert">' + esc(e.message) + '</div>';
    else toast(e.message, 'err');
  }
}
async function hapusFotoProfil() {
  if (!confirm('Hapus foto profil Anda? Badge akan kembali menampilkan inisial nama.')) return;
  try {
    const d = await api('/api/profil/foto', { method: 'DELETE' });
    if (d && d.user) ME = { ...ME, ...d.user };
    pasangAvatarSaya();
    renderProfilModal();
    toast('Foto profil dihapus.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitProfilPw() {
  const baru = $('#mProfilPwBaru').value, ulang = $('#mProfilPwBaru2').value;
  const msg = $('#profilPwMsg');
  if (baru !== ulang) { msg.innerHTML = '<div class="alert">Password baru dan ulangannya tidak sama.</div>'; return; }
  try {
    await api('/api/change-password', { method: 'POST', body: JSON.stringify({ lama: $('#mProfilPwLama').value, baru }) });
    msg.innerHTML = '<div class="ok">Password berhasil diganti.</div>';
    $('#mProfilPwLama').value = ''; $('#mProfilPwBaru').value = ''; $('#mProfilPwBaru2').value = '';
  } catch (e) { msg.innerHTML = '<div class="alert">' + esc(e.message) + '</div>'; }
}
function can(roles) { return ME && roles.includes(ME.peran); }
/* ---------- Hak Akses v1.7 (matriks dari server) ---------- */
// HAK = flag per modul untuk peran user yang login ({modul: {lihat,buat,ubah,hapus}}).
// null = belum dimuat/gagal dimuat → pakai daftar peran hardcode lama (fallback).
let HAK = null;
async function loadHakAksesSaya() {
  try { const d = await api('/api/hak-akses/saya'); HAK = d && d.modul ? d.modul : null; }
  catch (e) { HAK = null; }
}
function hakLihat(modul) { return HAK && HAK[modul] ? !!HAK[modul].lihat : null; }
function hakAksi(modul, aksi) { return HAK && HAK[modul] ? !!HAK[modul][aksi] : null; }

// v1.79 — menu Sidang TPP dan Antrean Sidang TPP digabung jadi SATU
// menu sidebar "Sidang TPP" bertab "Antrean | Jadwal & Hasil"
// (keputusan Fayhsa 16 Des 2026). Tab Antrean = isi menu Antrean
// lama (Litmas Layak anev belum didaftarkan ke jadwal); tab Jadwal &
// Hasil = isi menu Sidang TPP lama (jadwal, peserta terdaftar, hasil
// keputusan per peserta). Visibilitas tiap tab PERSIS visibilitas
// menu lamanya: tab Antrean mengikuti daftar peran menu Antrean lama
// (bukan modul matriks — semua peran), tab Jadwal & Hasil mengikuti
// lihat efektif modul 'sidang' (matriks + fungsi, hakLihat yang sama
// dengan menu Sidang TPP lama). Menu gabungan tampil bila salah satu
// tab tampil. Gerbang server tidak berubah sama sekali
// (/api/antrian-tpp tetap matriks sidang/lihat + OPERATOR_TPP).
const PERAN_TAB_ANTREAN_SIDANG_V179 = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'];
let SIDANG_TAB = 'antrean'; // tab aktif menu Sidang TPP gabungan
let SIDANG_DETAIL_ID = null; // id jadwal bila sedang di detail, selain itu null
function bisaLihatTabAntreanSidang() { return !!ME && PERAN_TAB_ANTREAN_SIDANG_V179.includes(ME.peran); }
function bisaLihatTabJadwalSidang() { return hakLihat('sidang') !== false; }
// Klik tab dalam halaman: tidak mengganti halaman dan tidak memaksa
// scroll (pola tab Anev/Profil, v1.78); entri history + hash kini
// diperbarui di tempat supaya muat ulang/Back tetap di tab ini.
async function gantiTabSidang(tab) {
  if (tab !== 'antrean' && tab !== 'jadwal') return;
  if (CUR_VIEW !== 'sidang') return show('sidang', tab);
  SIDANG_TAB = tab; SIDANG_DETAIL_ID = null;
  NAV_KEY_KINI = navKey('sidang', tab);
  try {
    if (window.history && history.replaceState) {
      const kini = history.state;
      history.replaceState({ ...(kini && kini.monalisa ? kini : {}), monalisa: true, view: 'sidang', arg: tab, key: NAV_KEY_KINI, scrollY: window.scrollY || 0 }, '', navHash('sidang', tab));
    }
  } catch (e) { /* history tidak tersedia: tab tetap berganti */ }
  const v = document.getElementById('appView');
  if (v) await renderSidang(v, tab);
}

/* ---------- Fungsi Tugas v1.10 ---------- */
// FUNGSI_SAYA = {fungsi: [...yang dipegang...], hak: {modul: {lihat,submit,edit,hapus}}}
// — dipakai chip "Fungsi saya" di Beranda & modal Atur Fungsi.
let FUNGSI_SAYA = null;
async function loadFungsiSaya() {
  try { FUNGSI_SAYA = await api('/api/fungsi/saya'); }
  catch (e) { FUNGSI_SAYA = null; }
}
function fungsiSayaList() { return (FUNGSI_SAYA && FUNGSI_SAYA.fungsi) || []; }
// v1.11 — apakah user yang login memegang satu fungsi tugas tertentu.
function punyaFungsiKode(kode) { return fungsiSayaList().some(f => f.kode === kode); }
// v1.47 — seluruh registrasi hanya Bagian Registrasi (Kasubsi
// Registrasi/Operator Registrasi) + Admin TU; Kepala/Kasi/Kasubsi lain
// hanya melihat. Menu Litmas hanya tampil: tidak ada tombol tambah
// Litmas — Litmas lahir dari wizard registrasi (assign layanan +
// penunjukan PK). Gerbang API tetap penentu di server.
function bisaBagianRegistrasi() {
  return ['ADMIN_TU', 'KASUBSI_REGISTRASI'].includes((ME || {}).peran) || punyaFungsiKode('OPERATOR_REGISTRASI');
}
function bisaBuatLitmas() { return bisaBagianRegistrasi(); }
// v1.95+v1.97 — pengakhiran satu pintu "Akhiri Pembimbingan":
// pejabat/Kasubsi Registrasi/Admin TU (gerbang existing v1.47)
// DITAMBAH PK penanggung jawab klien ini (Fayhsa 18 Des 2026).
// Bendera boleh_pengakhiran dari detail klien adalah cermin
// gerbang server yang sama; cadangan di bawah hanya bila detail
// lama tanpa bendera (PK penanggung jawab dari pk_pembimbingan).
// PK lain/Operator Registrasi tidak melihat tombolnya.
function bisaPengakhiranUI(k) {
  if (!ME) return false;
  if (k && k.boleh_pengakhiran !== undefined) return !!k.boleh_pengakhiran;
  if (['KEPALA', 'KASI', 'ADMIN_TU', 'KASUBSI_REGISTRASI'].includes(ME.peran)) return true;
  return ME.peran === 'PK' && !!k && !!k.pk_pembimbingan
    && String(k.pk_pembimbingan.id) === String(ME.id);
}
// v1.56 — PK kosong hanya tampil untuk peran berwenang
// menindaklanjuti penunjukan PK (Admin TU/Bagian Registrasi/
// pejabat); PK biasa hanya perbaikan beban kasusnya sendiri.
// Server juga tidak mengirim kategori/angkanya untuk PK biasa.
// v1.63 — Referensi berperan: kelola hanya Admin TU, pejabat/
// Registrasi lihat saja, PK tanpa menu (server tetap penentu).
// Pilihan dropdown form tetap tersedia untuk semua user.
function bisaLihatReferensi() {
  return !!ME && (['ADMIN_TU', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI',
    'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'].includes(ME.peran)
    || punyaFungsiKode('OPERATOR_REGISTRASI'));
}
function bisaKelolaReferensi() { return !!ME && ME.peran === 'ADMIN_TU'; }
// v1.65 — Tugas Saya khusus PK (Fayhsa 15 Des 2026 18:55 WIB):
// pejabat/Admin TU melihat tugas lewat menu Tugas PK. Lantai ini
// di atas matriks — menu/alamat langsung/tombol tidak tampil untuk
// non-PK walau matriks lama masih memberi lihat.
function bisaTugasSaya() { return !!ME && ME.peran === 'PK'; }
function bisaLihatPkKosong() {
  return !!ME && (['ADMIN_TU', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI',
    'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'].includes(ME.peran)
    || punyaFungsiKode('OPERATOR_REGISTRASI'));
}
// v1.29+v1.47 — tambah manual Pendampingan hanya Bagian Registrasi dan Admin TU.
function bisaBuatPendampingan() { return bisaBagianRegistrasi(); }
// v1.47 — keputusan Sidang TPP hanya pejabat berwenang/Operator TPP;
// PK penulis tidak bisa memutuskan sidang kliennya sendiri.
function bisaPutuskanSidangUI(it, s) {
  if (!ME) return false;
  // v1.78 — field server boleh_putuskan adalah penentu (satu
  // definisi gerbangKeputusanSidang dengan PUT keputusan);
  // hitungan lokal di bawah hanya cadangan payload lama.
  if (it && it.boleh_putuskan !== undefined && it.boleh_putuskan !== null) {
    return !!Number(it.boleh_putuskan);
  }
  // PK penulis tidak mencatat keputusan kliennya sendiri, walau
  // memegang fungsi Operator TPP (server juga menolak).
  if (it && (String(it.litmas_pk_id ?? '') === String(ME.id) || String(it.klien_pk_id ?? '') === String(ME.id))) return false;
  // Keputusan hanya sesudah waktu sidang tiba.
  if (s && s.tanggal) {
    const waktuSidang = String(s.tanggal).slice(0, 10) + ' ' + (/^\d{2}:\d{2}$/.test(String(s.waktu || '')) ? s.waktu : '23:59');
    const kini = new Date();
    const kiniStr = kini.getFullYear() + '-' + String(kini.getMonth() + 1).padStart(2, '0') + '-'
      + String(kini.getDate()).padStart(2, '0') + ' ' + String(kini.getHours()).padStart(2, '0')
      + ':' + String(kini.getMinutes()).padStart(2, '0');
    if (waktuSidang > kiniStr) return false;
  }
  return adalahOperatorTppUI();
}
// v1.78 — keterangan di baris peserta untuk akun yang tidak
// melihat tombol Submit/Ubah Keputusan: siapa yang submit,
// bukan kolom kosong. Bunyi utama dari server
// (keterangan_keputusan, gerbang yang sama); cadangan lokal
// selaras untuk payload lama. Sudah diputuskan: hasil +
// dicatat siapa/kapan bila datanya ada.
function keteranganKeputusanPesertaHTML(it, s) {
  const diputuskan = ['Disetujui', 'Ditolak', 'Perlu Perbaikan'].includes(it.keputusan);
  const dicatat = it.keputusan_dicatat_nama
    ? 'Dicatat ' + esc(it.keputusan_dicatat_nama)
      + (it.keputusan_dicatat_pada ? ' • ' + esc(String(it.keputusan_dicatat_pada).slice(0, 16)) : '')
    : '';
  if (bisaPutuskanSidangUI(it, s)) {
    return dicatat ? '<div class="muted small">' + dicatat + '</div>' : '';
  }
  let ket = it.keterangan_keputusan || '';
  if (!ket) {
    const penulis = ME
      && (String(it.litmas_pk_id ?? '') === String(ME.id)
        || String(it.klien_pk_id ?? '') === String(ME.id));
    ket = penulis
      ? (diputuskan
        ? 'Keputusan dicatat Operator Sidang TPP/Admin TU lain — penulis tidak mengubah keputusan kliennya sendiri'
        : 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU lain (penulis tidak mencatat keputusan kliennya sendiri)')
      : (diputuskan
        ? 'Keputusan dicatat Operator Sidang TPP/Admin TU — perubahan keputusan juga oleh Operator Sidang TPP/Admin TU'
        : 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU');
  }
  return '<div class="muted small">' + esc(ket)
    + (dicatat ? '<br>' + dicatat : '') + '</div>';
}
function adalahOperatorTppUI() {
  return !!ME && (ME.peran === 'ADMIN_TU' || punyaFungsiKode('OPERATOR_TPP'));
}
function bisaUbahSidangUI() { return adalahOperatorTppUI(); }
// v1.34 — Ubah Assign Layanan khusus Bagian Registrasi (peran sama
// seperti assign layanan + Operator Registrasi). PK tidak melihat
// tombolnya; gerbang API-nya di PUT /api/klien/:id/layanan/:id.
// v1.34 — arsip data salah input khusus Admin TU (server juga
// menolak peran lain dengan 403; tombol tidak tampil untuk mereka).
function bisaArsip() { return !!(ME && ME.peran === 'ADMIN_TU'); }
function bisaUbahAssignLayanan() { return bisaBagianRegistrasi(); } // v1.47
// v1.30 — Registrasi (Kasubsi Registrasi / Operator Registrasi).
function bisaRegistrasi() {
  return (ME || {}).peran === 'KASUBSI_REGISTRASI' || punyaFungsiKode('OPERATOR_REGISTRASI');
}
// v1.30 — lencana status pengingat WhatsApp terakhir (alasan umum saja,
// bukan error teknis mentah).
function pengingatBadge(p) {
  if (!p) return '';
  if (p.status === 'TERKIRIM') return '<span class="badge">Pengingat terkirim</span>';
  if (p.status === 'GAGAL') return '<span class="badge danger">Pengingat gagal terkirim — coba kirim ulang</span>';
  return `<span class="badge warn">Pengingat dilewati${p.alasan ? ' — ' + esc(p.alasan) : ''}</span>`;
}
function fonnteNonaktifBadge(aktif) {
  return aktif ? '' : '<span class="badge slate">Pengingat WhatsApp belum aktif</span>';
}
// Tombol sprint satu pintu tampilan (v1.71): satu tombol Surat
// Perintah (Sprint) DRAFT/TERBIT + upload scan tanda tangan Kepala
// (Registrasi/Admin TU, sprint DRAFT).
function sprintButtonsHTML(litmasId, sprint, hentiPropagasi) {
  if (!litmasId) return '';
  // v1.71 (screenshot Fayhsa: tombol tugas berantakan) — SATU tombol
  // Surat Perintah (Sprint) DRAFT/TERBIT: v1.74 membuka URL draft
  // Google Docs (sprint.url dari server) di tab baru bila ada,
  // bila tidak ada membuka halaman sprint existing. Tanpa label
  // cadangan/jalur draft di permukaan tugas/Litmas/alur/
  // monitoring/pengingat. Upload Scan TTD tetap untuk
  // Registrasi/Admin TU bila DRAFT. Sprint belum ada: tombol hanya
  // untuk yang boleh membuat susulan (Registrasi/Admin TU/Kepala/
  // Kasi, gerbang server sama).
  if (!sprint && !(bisaRegistrasi() || can(['ADMIN_TU', 'KEPALA', 'KASI']))) return '';
  const status = sprint && sprint.status ? sprint.status : 'DRAFT';
  const label = 'Surat Perintah (Sprint) ' + status;
  const henti = hentiPropagasi ? 'event.stopPropagation(); ' : '';
  let h = '';
  if (sprint && sprint.url) {
    h += `<a class="ghost sm noprint btnlike" href="${esc(sprint.url)}" target="_blank" rel="noopener" onclick="${henti}">${esc(label)}</a>`;
  } else {
    h += `<button class="ghost sm noprint" data-preview-url="/api/litmas/${litmasId}/sprint" data-preview-judul="Surat Perintah (Sprint)" data-preview-nama="Surat Perintah (Sprint).html" onclick="${henti}">${esc(label)}</button>`; // v1.84 preview dulu
  }
  if (sprint && sprint.id && sprint.status === 'DRAFT' && (bisaRegistrasi() || can(['ADMIN_TU']))) {
    h += `<label class="ghost sm noprint btnlike" style="cursor:pointer" onclick="${henti}">Upload Scan TTD<input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" onchange="uploadTtdSprint(${litmasId}, ${sprint.id}, this)"></label>`;
  }
  return h;
}
async function uploadTtdSprint(litmasId, sprintId, input) {
  const f = input && input.files && input.files[0];
  if (!f) return;
  const fd = new FormData(); fd.append('file', f);
  try {
    const r = await fetch('/api/litmas/' + litmasId + '/sprint/' + sprintId + '/ttd', { method: 'POST', body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Gagal mengunggah scan tanda tangan');
    toast('Scan tanda tangan tersimpan — sprint TERBIT.');
    if (CUR_VIEW === 'profil' && CUR_KLIEN) await profil(CUR_KLIEN.id);
    else if (CUR_VIEW === 'litmas') loadLitmasList();
    else if (CUR_VIEW === 'monitoring') show('monitoring');
  } catch (e) { toast(e.message, 'err'); }
}
async function kirimUlangPengingat(id) {
  try {
    const d = await api('/api/pengingat/' + id + '/kirim-ulang', { method: 'POST', body: JSON.stringify({}) });
    if (d.status === 'TERKIRIM') toast('Pengingat terkirim.');
    else toast('Pengingat belum terkirim' + (d.alasan ? ' — ' + d.alasan : '') + '.', 'err');
    loadPengingatGagal();
  } catch (e) { toast(e.message, 'err'); }
}
// v1.30 — kartu pengingat gagal di Monitoring (Registrasi/Admin TU;
// tombol kirim ulang hanya Registrasi).
async function loadPengingatGagal() {
  const el = document.getElementById('pengingatGagalCard');
  if (!el) return;
  try {
    const d = await api('/api/pengingat?status=GAGAL');
    const rows = d.rows || [];
    el.innerHTML = `<div class="card anim-in-3"><div class="card-head"><div><h3>Pengingat WhatsApp Gagal</h3>
      <p class="muted" style="margin:0">Pengingat yang gagal terkirim ke PK. ${d.fonnte_aktif ? '' : 'Pengingat WhatsApp belum aktif.'}</p></div>
      ${fonnteNonaktifBadge(d.fonnte_aktif)}</div>
      ${rows.length ? rows.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.klien_nama || '—')}</b> <span class="muted">• ${esc(p.litmas_no || '')}</span>
        <div class="meta">Untuk PK ${esc(p.pk_nama || '—')} • ${esc(p.jenis || '')} • ${fmtTgl(p.created_at)} — pengingat gagal terkirim, coba kirim ulang</div></div>
        <div class="btn-row">${p.litmas_id ? sprintButtonsHTML(p.litmas_id, p.sprint) : ''}${bisaRegistrasi() ? `<button class="primary sm" onclick="kirimUlangPengingat(${p.id})">Kirim ulang</button>` : ''}</div></div>`).join('')
      : '<p class="muted">Tidak ada pengingat yang gagal.</p>'}</div>`;
  } catch (e) { el.innerHTML = ''; }
}
// v1.22 — nomor registrasi tampil (klarifikasi 09:08 WIB): nomor LAMA
// bila ada, bila kosong pakai nomor baru. Satu helper untuk semua layar;
// no_registrasi tetap kunci internal/unik baris. Bentuk baris yang
// didukung: baris klien (no_register_lama/no_registrasi) dan baris join
// (klien_no_register_lama/klien_no_registrasi).
const POLA_NOMOR_REGISTER_RESMI_UI = /^(\d{4,})\/(AN|AB|DW)\/(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\/(\d{4})$/;
const BULAN_ROMAWI_UI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
// v1.83 — cermin petakanRegLamaV183 server: REG lama -> format
// standar NNNN/KODE/BULAN_ROMAWI/TAHUN khusus tampilan (data
// tersimpan utuh). Server melengkapi no_registrasi_tampil di
// semua respons API (sumber kategori/tanggal dari baris klien),
// jadi nomor sama di semua permukaan; cermin ini untuk objek
// lokal (toast/cache) yang tidak lewat respons itu.
function petakanRegLamaUI(reg, k) {
  const m = /^REG-(\d{4})-(.+)$/i.exec(String(reg || '').trim());
  if (!m) return null;
  const digit = m[2].replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const urut = (digit || String((k && (k.klien_id || k.id)) || '0').replace(/\D/g, '') || '0').padStart(4, '0');
  const kategori = k && (k.kategori || k.klien_kategori);
  const tglSumber = k && (k.tgl_daftar || k.klien_tgl_daftar || k.created_at || k.klien_created_at);
  let kode = 'DW';
  if (kategori === 'Anak') {
    kode = 'AN';
    const program = String((k && (k.jenis_program || k.klien_jenis_program)) || '').toUpperCase();
    if (program === 'ANAK_DI_BAWAH_12') kode = 'AB';
    else if (k.tgl_lahir && tglSumber) {
      const lahir = new Date(String(k.tgl_lahir).slice(0, 10) + 'T00:00:00');
      const acuan = new Date(String(tglSumber).slice(0, 10) + 'T00:00:00');
      if (!Number.isNaN(lahir.getTime()) && !Number.isNaN(acuan.getTime())) {
        let usia = acuan.getFullYear() - lahir.getFullYear();
        if (acuan.getMonth() < lahir.getMonth()
          || (acuan.getMonth() === lahir.getMonth() && acuan.getDate() < lahir.getDate())) usia--;
        if (usia < 12) kode = 'AB';
      }
    }
  }
  const mm = /^(\d{4})-(\d{2})/.exec(String(tglSumber || ''));
  const bulan = mm && Number(mm[2]) >= 1 && Number(mm[2]) <= 12
    ? BULAN_ROMAWI_UI[Number(mm[2]) - 1] : 'I';
  return `${urut}/${kode}/${bulan}/${m[1]}`;
}
function noRegTampil(k) {
  if (!k) return '';
  // v1.80/v1.83 — nomor standar resmi tampil bila ada di kolom
  // mana pun; sesudahnya nomor lama asli; REG lama dipetakan ke
  // format standar tampilan (tidak pernah REG mentah lagi).
  if (k.no_registrasi_tampil) return String(k.no_registrasi_tampil);
  const kandidat = [k.no_register_lama, k.klien_no_register_lama,
    k.no_registrasi, k.klien_no_registrasi]
    .map(v => (v === undefined || v === null ? '' : String(v).trim()))
    .filter(Boolean);
  const standar = kandidat.find(v => POLA_NOMOR_REGISTER_RESMI_UI.test(v.toUpperCase()));
  if (standar) return standar.toUpperCase();
  const lama = kandidat.find(v => !/^REG-/i.test(v));
  if (lama) return lama;
  const reg = kandidat[0] || '';
  return petakanRegLamaUI(reg, k) || reg;
}
// v1.22 — lencana CONTOH (klarifikasi 09:08 WIB): is_contoh TEXT '0' di
// DB snapshot/terintegrasi truthy di JS — hanya 1/'1'/true yang tampil.
function isContoh(k) { return !!k && (k.is_contoh === 1 || k.is_contoh === '1' || k.is_contoh === true); }
// v1.22 (09:16) — lencana kategori: Dewasa biru (info), Anak ungu
// (violet) — warna berbeda, konsisten dengan lencana kategori di Beranda
// (daftar Litmas mendekati tenggat).
function kategoriBadge(kat) {
  if (kat === 'Anak') return '<span class="badge violet">Anak</span>';
  if (kat === 'Dewasa') return '<span class="badge info">Dewasa</span>';
  return `<span class="badge slate">${esc(kat || '-')}</span>`;
}
function fungsiChipHTML(f) {
  const oto = f.otomatis_dari_jabatan || f.otomatis;
  return `<span class="chip${oto ? '' : ' gold'}" title="${esc(f.deskripsi || f.nama)}">${esc(f.nama)}${oto ? ' <span class="muted">• Otomatis</span>' : ''}</span>`;
}
function toggleSidebar(force) {
  const sb = $('#sidebar'), sc = $('#sideScrim');
  const open = force !== undefined ? force : !sb.classList.contains('open');
  sb.classList.toggle('open', open); sc.classList.toggle('hidden', !open);
}

/* ---------- Shell ---------- */
function navItems() {
  const all = [
    ['dashboard', 'Beranda', 'home', 'Menu Utama'],
    ['tugas-saya', 'Tugas Saya', 'check', 'Menu Utama', ['PK']],
    ['registrasi', 'Registrasi', 'clipboard', 'Menu Utama', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']],
    ['klien', 'Daftar Klien', 'users', 'Menu Utama'],
    ['perbaikan', 'Data Perlu Perbaikan', 'alert', 'Menu Utama'],
    ['litmas', 'Litmas', 'doc', 'Litmas & Sidang'],
    ['pendampingan', 'Pendampingan Anak', 'users', 'Litmas & Sidang'],
    ['anev', 'Anev — Pemeriksaan Litmas', 'check', 'Litmas & Sidang'],
    ['sidang', 'Sidang TPP', 'gavel', 'Litmas & Sidang'], // v1.79 satu menu bertab Antrean | Jadwal & Hasil
    ['monitoring', 'Monitoring', 'chart', 'Laporan & Agenda'],
    ['peta', 'Peta Sebaran Klien', 'map', 'Laporan & Agenda', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU']],
    ['pembimbingan', 'Pembimbingan', 'clipboard', 'Pembimbingan'],
    ['izin', 'Izin Luar Kota/Negeri', 'doc', 'Pembimbingan'],
    ['pengawasan', 'Pengawasan', 'shield', 'Pembimbingan'],
    ['tahap', 'Fase Pembimbingan & Penilaian Ulang', 'clock', 'Pembimbingan'],
    ['kelompok', 'Kelompok Layanan Bimbingan Integrasi', 'users', 'Pembimbingan', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']],
    ['tugas-pk', 'Tugas PK', 'check', 'Pembimbingan', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']],
    ['bimker', 'Bimbingan Kerja', 'briefcase', 'Pembimbingan'],
    ['pelanggaran', 'Pelanggaran & Pencabutan', 'alert', 'Pembimbingan'],
    ['laporan', 'Laporan & Statistik', 'chart', 'Laporan & Agenda'],
    ['agenda', 'Agenda & Pengingat', 'cal', 'Laporan & Agenda'],
    ['referensi', 'Referensi', 'book', 'Data Master', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']], // v1.63 PK tanpa menu Referensi
    ['users', 'Manajemen User', 'shield', 'Data Master', ['KEPALA', 'ADMIN_TU']],
    ['hak-akses', 'Hak Akses', 'shield', 'Data Master', ['ADMIN_TU']],
    ['fungsi', 'Fungsi Tugas', 'shield', 'Data Master', ['ADMIN_TU']],
    // v1.32 — Ruang Admin Fonnte: kelola hanya ADMIN_TU; KEPALA lihat
    // status/log saja. Bukan modul matriks hak akses — gerbang peran di
    // sini + API (peran lain menu tersembunyi, API 403).
    ['admin-fonnte', 'Admin Fonnte & Draft Sprint', 'shield', 'Administrasi', ['KEPALA', 'ADMIN_TU']],
    // v1.34 — Arsip data salah input: hanya Admin TU (bukan modul
    // matriks hak akses — gerbang peran di sini + API).
    ['arsip', 'Arsip Data', 'doc', 'Administrasi', ['ADMIN_TU']],
    // v1.87 — Audit Log tracing perubahan semua user: hanya
    // Admin TU (bukan modul matriks hak akses — gerbang peran di
    // sini + API 403 untuk peran lain termasuk Kepala).
    ['audit-log', 'Audit Log', 'doc', 'Administrasi', ['ADMIN_TU']],
  ];
  // v1.7 — menu dirender dari matriks hak akses (GET /api/hak-akses/saya
  // saat login). Bila matriks belum dimuat, pakai daftar peran lama.
  return all.filter(([k, , , , roles]) => {
    // v1.65 — lantai Tugas Saya: khusus PK, pejabat lewat Tugas PK.
    if (k === 'tugas-saya') {
      if (!bisaTugasSaya()) return false;
      const mTugas = hakLihat(k);
      return mTugas !== null ? mTugas : true;
    }
    // v1.79 — menu Sidang TPP gabungan tampil bila tab Antrean atau
    // tab Jadwal & Hasil tampil (visibilitas menu lama masing-masing).
    if (k === 'sidang') return bisaLihatTabAntreanSidang() || bisaLihatTabJadwalSidang();
    // v1.63 — lantai Referensi: PK biasa tidak pernah tampil walau
    // matriks lama masih memberi lihat; Operator Registrasi tampil.
    if (k === 'referensi') {
      if (!bisaLihatReferensi()) return false;
      const mRef = hakLihat(k);
      return mRef !== null ? mRef : true;
    }
    const m = hakLihat(k);
    if (m !== null) return m;
    return (!roles || can(roles));
  });
}
function bangunNav() {
  const items = navItems(); let lastLabel = '';
  $('#nav').innerHTML = items.map(([k, l, ic, grp]) => {
    const head = grp !== lastLabel ? `<div class="nav-label">${grp}</div>` : ''; lastLabel = grp;
    return head + `<button data-nav="${k}" onclick="show('${k}', undefined, {menu:true})">${ico(ic)}<span>${l}</span></button>`;
  }).join('');
  refreshPerbaikanBadge();
  refreshAnevBadge();
}
// v1.31 — lencana antrean Anev di menu (pemeriksa: ditugaskan +
// menunggu yang sah diambil; penulis: perlu perbaikan; pejabat/
// Admin: semua antrean progres).
async function refreshAnevBadge() {
  if (hakLihat('anev') === false) return;
  const btn = document.querySelector('#nav button[data-nav="anev"]');
  if (!btn) return;
  try {
    const r = await api('/api/anev/antrean');
    const old = btn.querySelector('.nav-badge'); if (old) old.remove();
    const n = r && r.hitungan ? r.hitungan.badge : 0;
    if (n > 0) btn.insertAdjacentHTML('beforeend', `<span class="nav-badge">${n}</span>`);
  } catch (e) { /* abaikan — lencana tidak wajib */ }
}
// v1.9 — badge jumlah baris MENUNGGU di menu "Data Perlu Perbaikan".
async function refreshPerbaikanBadge() {
  if (hakLihat('perbaikan') === false) return;
  const btn = document.querySelector('#nav button[data-nav="perbaikan"]');
  if (!btn) return;
  try {
    const r = await api('/api/perbaikan/ringkasan');
    const old = btn.querySelector('.nav-badge'); if (old) old.remove();
    if (r.menunggu > 0) btn.insertAdjacentHTML('beforeend', `<span class="nav-badge">${r.menunggu}</span>`);
  } catch (e) { /* abaikan — badge tidak wajib */ }
}
function markNavActive(k) { document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === k)); }
async function start(dariLogin) {
  // v2.08 — overlay loading HANYA sesudah aksi login/ganti
  // password eksplisit di halaman ini (dariLogin=true dari
  // handler login/changePw). Akar keluhan Fayhsa 19 Des 2026
  // "masih stuck di loading awal sesudah v2.07": boot dengan
  // sesi masih aktif ikut lewat start() dan memutar overlay
  // minimum 3,4 dtk tiap buka/refresh halaman — dari sisi
  // pengguna itu persis loading awal, dan di HP (server +
  // browser satu perangkat) terasa stuck. Kini boot sesi aktif
  // langsung masuk aplikasi tanpa overlay sama sekali;
  // sebelum login overlay tidak pernah tampil.
  tandaiSesiMungkinAktifV210(true); lepasSembunyiLoginV210(); // v2.10 sesi terbukti aktif
  if (dariLogin) tampilkanLoadingSetelahLoginV206();
  else { try { hideLoadingOverlay(true); } catch (e) { const ovAwal = document.getElementById('loadingOverlay'); if (ovAwal && ovAwal.parentNode) ovAwal.parentNode.removeChild(ovAwal); } } // v2.10 boot sesi aktif: overlay tidak dibuat sama sekali
  // v2.07 — seluruh isi start() di dalam try/finally: dulu
  // galat apa pun sesudah overlay tampil (data user tak lengkap,
  // bangunNav/show melempar) melewati hideLoadingOverlay() di
  // akhir dan hanya failsafe 5 detik yang melepas overlay di
  // atas shell setengah jadi. Kini overlay selalu dilepas di
  // finally dan galatnya dilaporkan jujur lewat toast.
  try {
  if (!ME) { sesiBerakhirKeLogin(); return; }
  $('#loginView').classList.add('hidden'); $('#changePwView').classList.add('hidden');
  $('#appShell').classList.remove('hidden');
  const bannerSim = document.getElementById('modeSimulasiBanner');
  if (bannerSim) bannerSim.classList.toggle('hidden', !modeSimulasi());
  $('#userInfo').textContent = ME.nama;
  $('#userRole').textContent = ME.peran_label + ' • ' + seksiLabel(ME.seksi);
  $('#topUser').textContent = ME.nama;
  pasangAvatarSaya(); // v1.64 foto profil / inisial di sidebar + topbar
  // v1.7 — matriks hak akses dimuat dulu supaya menu dirender sesuai hak user.
  // v1.10 — fungsi tugas yang dipegang ikut dimuat (chip "Fungsi saya").
  // v1.89 — hak akses + fungsi dimuat paralel (sebelumnya berurutan).
  await Promise.all([loadHakAksesSaya(), loadFungsiSaya()]);
  if (!ME) return; // v2.06 sesi berakhir selagi start(): jangan hidupkan lagi aplikasi di belakang login
  bangunNav();
  $('#todayChip').textContent = '📅 ' + new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const seqAwal = NAV_SEQ; // v1.20.3 — token navigasi sebelum referensi dimuat.
  // v1.89 — referensi form (17 permintaan) dimuat di latar, Beranda
  // tidak lagi menunggunya: form yang butuh referensi tetap menunggu
  // pastikanRefForm() (v1.68, wizard), dropdown lain terisi begitu
  // referensi tiba (pola ddSaran v1.68). Kegagalan dicoba lagi pada
  // panggilan pastikanRefForm berikutnya seperti sebelumnya.
  loadRefs().catch(() => {});
  if (seqAwal === NAV_SEQ) {
    // v1.59 — buka dari hash riwayat bila ada (mis. muat ulang di
    // halaman detail), selain itu Beranda seperti biasa.
    const mHash = /^#\/([a-z-]+)(?:\/(.+))?$/.exec(location.hash || '');
    const viewHash = mHash && ['dashboard','klien','perbaikan','registrasi','tugas-saya','tugas-pk','profil','litmas','pendampingan','anev','sidang','antrian-tpp','alur','monitoring','peta','bimker','pembimbingan','izin','pengawasan','tahap','kelompok','pelanggaran','laporan','agenda','referensi','users','hak-akses','fungsi','admin-fonnte','arsip','audit-log'].includes(mHash[1]) ? mHash[1] : null;
    if (viewHash) show(viewHash, mHash[2] ? decodeURIComponent(mHash[2]) : undefined);
    else show('dashboard');
  } // v1.20.3 — jangan paksa kembali ke Beranda bila pengguna sudah pindah menu saat referensi dimuat (di server dingin loadRefs bisa molor belasan detik karena /api/peta-sebaran yang berat memblokir event loop Node).
  } catch (e) {
    if (ME) { try { toast('Aplikasi gagal dimuat penuh — coba muat ulang halaman.', 'err'); } catch (e2) {} }
  } finally {
    hideLoadingOverlay(); // v2.06 aplikasi siap (dashboard tampil); minimum 3,4 dtk tetap dijaga hideLoadingOverlay. v2.07: finally = selalu dilepas, juga saat galat/sesi berakhir di tengah.
  }
}
// v1.68 — referensi form dimuat PARALEL satu janji bersama. Akar list
// kosong: dulu 17 permintaan berurutan dan menu sudah bisa diklik
// sebelum selesai, jadi wizard/form yang dibuka duluan dirender dari
// REFS kosong (select hanya placeholder, datalist belum ada) dan
// tidak pernah diisi ulang sesudah referensi tiba. Kini: (1) semua
// permintaan jalan bersamaan, (2) form yang membutuhkan referensi
// menunggu pastikanRefForm() sebelum dirender, (3) kunci yang gagal
// dimuat dicoba lagi pada panggilan berikutnya, bukan kosong selamanya.
let _refFormJanji = null;
let _refFormGagal = new Set();
const REF_FORM_LAMA = ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'lapas', 'rutan', 'jenis_program', 'mitra'];
const REF_FORM_BARU = [['tindak-pidana', 'ref_tp'], ['upt-aph', 'upt_aph'], ['pendidikan', 'pendidikan'], ['pekerjaan', 'pekerjaan'], ['hubungan', 'hubungan'], ['jenis-litmas', 'ref_jenis_litmas'], ['penerbit-dasar-hukum', 'penerbit_dasar_hukum']];
async function muatRefFormSekali() {
  const gagal = new Set();
  const tugas = [];
  for (const t of REF_FORM_LAMA) {
    if (Array.isArray(REFS[t]) && !_refFormGagal.has(t)) continue;
    tugas.push(api('/api/ref-form/' + t).then(d => { REFS[t] = Array.isArray(d) ? d : (d.rows || []); })
      .catch(() => { if (!Array.isArray(REFS[t])) REFS[t] = []; gagal.add(t); }));
  }
  for (const [key, prop] of REF_FORM_BARU) {
    if (Array.isArray(REFS[prop]) && !_refFormGagal.has(prop)) continue;
    tugas.push(api('/api/ref-form/' + key).then(d => { REFS[prop] = d.rows || d; })
      .catch(() => { if (!Array.isArray(REFS[prop])) REFS[prop] = []; gagal.add(prop); }));
  }
  if (!PKLIST.length || _refFormGagal.has('pklist')) {
    tugas.push(api('/api/pk-list').then(d => { PKLIST = Array.isArray(d) ? d : []; })
      .catch(() => { gagal.add('pklist'); }));
  }
  if (!JENIS_LITMAS.length || _refFormGagal.has('jenis_litmas')) {
    tugas.push(api('/api/ref-form/jenis_litmas').then(d => {
      if (Array.isArray(d) && d.length) JENIS_LITMAS = d; else gagal.add('jenis_litmas');
    }).catch(() => { gagal.add('jenis_litmas'); }));
  }
  if (!ALASAN_PENCABUTAN.length || _refFormGagal.has('alasan')) {
    tugas.push(api('/api/ref-form/alasan-pencabutan').then(d => {
      ALASAN_PENCABUTAN = Array.isArray(d) && d.length
        ? d.map(x => typeof x === 'string' ? x : (x.nama || x.alasan || x.kode))
        : DEFAULT_ALASAN_PENCABUTAN;
    }).catch(() => { if (!ALASAN_PENCABUTAN.length) ALASAN_PENCABUTAN = DEFAULT_ALASAN_PENCABUTAN; gagal.add('alasan'); }));
  }
  await Promise.all(tugas);
  _refFormGagal = gagal;
  siapkanDatalistRef();
  return REFS;
}
function pastikanRefForm() {
  if (!_refFormJanji) {
    _refFormJanji = muatRefFormSekali().finally(() => { _refFormJanji = null; });
  }
  return _refFormJanji;
}
async function loadRefs() { return pastikanRefForm(); }
// v1.5 — datalist referensi master: dropdown saran + isian bebas bila nilai
// tidak ada di daftar (nilai asli tetap disimpan, dicatat "di luar referensi"
// saat impor). Dibuat sekali di body setelah loadRefs.
function pastikanDatalist(id, values) {
  let dl = document.getElementById(id);
  if (!dl) { dl = document.createElement('datalist'); dl.id = id; document.body.appendChild(dl); }
  dl.innerHTML = (values || []).map(v => `<option value="${esc(v)}">`).join('');
  return id;
}
function siapkanDatalistRef() {
  pastikanDatalist('dl-pendidikan', (REFS.pendidikan || []).map(x => x.nama));
  pastikanDatalist('dl-pekerjaan', (REFS.pekerjaan || []).map(x => x.nama));
  pastikanDatalist('dl-hubungan', (REFS.hubungan || []).map(x => x.nama));
  pastikanDatalist('dl-upt-aph', (REFS.upt_aph || []).map(x => x.nama));
  pastikanDatalist('dl-kelurahan', (REFS.kelurahan || []).map(x => x.nama));
  pastikanDatalist('dl-kecamatan', (REFS.kecamatan || []).map(x => x.nama));
  pastikanDatalist('dl-penerbit', (REFS.penerbit_dasar_hukum || []).map(x => x.nama));
  // v1.68 — Asal Lapas/Rutan: daftar khusus UPT pemasyarakatan dari
  // referensi yang sama (bukan seluruh APH), supaya pilihan tepat.
  pastikanDatalist('dl-lapas-rutan', (REFS.upt_aph || [])
    .filter(x => ['LAPAS', 'RUTAN', 'LPKA'].includes(String(x.jenis || '').toUpperCase())
      || /^(lapas|rutan|lpka)\b/i.test(x.nama || ''))
    .map(x => x.nama));
}
// v1.5 — kode register Litmas untuk satu jenis (dari ref_jenis_litmas):
// kelompok DEWASA/ANAK sesuai kategori klien, fallback kode umum (PB, CB...).
function kodeRegisterLitmas(jenisKode, namaJenis, kategori) {
  const rows = REFS.ref_jenis_litmas || [];
  const kel = kategori === 'Anak' ? 'ANAK' : 'DEWASA';
  const r = rows.find(x => x.kelompok === kel && (x.jenis || '').toLowerCase() === String(namaJenis || '').toLowerCase())
    || rows.find(x => x.kelompok === 'UMUM' && x.kode === jenisKode);
  return r ? r.kode : null;
}
// v1.5 — autocomplete Pasal dari ref_tindak_pidana. Dipasang lewat onfocus
// (idempotent) agar tetap bekerja walau form di-render ulang.
// inputId: input pasal; infoId: elemen info; tindakId: select tindak pidana;
// hiddenId: input hidden ref_tindak_pidana_id.
// v1.44 — label referensi tindak pidana dua lapis: nama baku + penanda
// Historis + padanan aktifnya (pasal historis tidak diganti diam-diam).
function labelRefTindakPidana(r) {
  if (!r) return '—';
  let t = r.nama_baku || r.tindak_pidana || r.perkara || '—';
  if (r.status === 'HISTORIS') {
    t += ' (historis)';
    if (r.padanan_pasal) t += ' → padanan Pasal ' + r.padanan_pasal + (r.padanan_ayat ? ' ayat (' + r.padanan_ayat + ')' : '') + ' ' + (r.padanan_undang_undang || '');
    else if (r.padanan && r.padanan.pasal) t += ' → padanan Pasal ' + r.padanan.pasal + (r.padanan.ayat ? ' ayat (' + r.padanan.ayat + ')' : '') + ' ' + (r.padanan.undang_undang || '');
  }
  return t;
}
function pasalRefHTML(ref, pasalTeks) {
  const dasar = pasalTeks || (ref && ref.pasal ? 'Pasal ' + ref.pasal + (ref.ayat ? ' ayat (' + ref.ayat + ')' : '') : '-');
  if (!ref) return esc(dasar);
  let t = esc(dasar);
  if (ref.undang_undang) t += ' ' + esc(ref.undang_undang);
  if (ref.status === 'HISTORIS') {
    t += ' <span class="badge slate">historis</span>';
    const p = ref.padanan;
    if (p && p.pasal) t += `<div class="meta">Padanan berlaku: Pasal ${esc(p.pasal)}${p.ayat ? ' ayat (' + esc(p.ayat) + ')' : ''} ${esc(p.undang_undang || '')}${p.nama_baku ? ' — ' + esc(p.nama_baku) : ''}</div>`;
  }
  return t;
}
// v1.68 — SATU field perkara: Pasal & tindak pidana. Dulu empat
// isian untuk satu hal (Tindak pidana otomatis + Pasal + Perkara
// utama + UU/KUHP) membingungkan. Kini satu dropdown referensi:
// ketik nomor pasal ATAU nama tindak pidana/perkara, pilih satu
// baris referensi; tindak pidana, UU, dan kategori turunan server
// dari baris itu. Nilai lama perkara_utama/uu/tindak tetap tersimpan
// di database dan tampil sebagai catatan lama (tidak ditimpa form).
function pasalTindakFieldHTML(prefix, nilaiPasal, refId, catatanLama) {
  return `<div class="full"><label>Pasal &amp; tindak pidana</label><input id="${prefix}Pasal" value="${esc(nilaiPasal || '')}" placeholder="Ketik nomor pasal / nama tindak pidana, pilih dari referensi" onfocus="pasangAutocompletePasal('${prefix}Pasal','${prefix}PasalInfo',null,'${prefix}RefTpId')"><input type="hidden" id="${prefix}RefTpId" value="${esc(refId || '')}"><p class="hint" id="${prefix}PasalInfo">${catatanLama ? esc(catatanLama) : 'Tindak pidana, UU, dan kategori terisi otomatis dari pilihan referensi.'}</p></div>`;
}
// v1.68 — tanggal tahapan pidana satu set label di semua form:
// Mulai Ditahan, 1/3, 1/2, 2/3 (MANUAL dari surat Lapas, tidak
// pernah dihitung otomatis), Ekspirasi (tanggal akhir).
function tahapanPidanaHTML(prefix, v, onchange) {
  const oc = onchange ? ` onchange="${onchange}"` : '';
  const f = (id, label, val) => `<div><label>${label}</label><input id="${prefix}${id}" type="date" value="${esc(val || '')}"${oc}></div>`;
  return f('TglDitahan', 'Mulai Ditahan', v.tgl_mulai_ditahan)
    + f('TglSepertiga', '1/3 Masa Pidana', v.tgl_sepertiga)
    + f('TglSetengah', '1/2 Masa Pidana', v.tgl_setengah)
    + f('TglDuapertiga', '2/3 Masa Pidana (manual dari surat Lapas)', v.tgl_duapertiga)
    + f('TglEkspirasi', 'Ekspirasi (tanggal akhir)', v.tgl_ekspirasi);
}
function tahapanPidanaBody(prefix) {
  const v = id => { const el = document.getElementById(prefix + id); return el ? (el.value || null) : null; };
  return { tgl_mulai_ditahan: v('TglDitahan'), tgl_sepertiga: v('TglSepertiga'),
    tgl_setengah: v('TglSetengah'), tgl_duapertiga: v('TglDuapertiga'), tgl_ekspirasi: v('TglEkspirasi') };
}
// v1.68 (Fayhsa 15 Des 2026 21:40 WIB) — SEMUA field perkara/program
// hanya di Assign Layanan, satu field satu kali tampil, tidak ada
// yang dobel di Data Klien maupun di dalam Assign sendiri. Set ini
// dipakai langkah Assign wizard + modal Ubah Assign (koreksi assign
// yang belum berjalan): lama pidana, perkara lain (+rincian perkara
// tambahan), Pasal & tindak pidana (satu field, tindak/UU otomatis),
// asal Lapas/Rutan, vonis, nomor+tanggal putusan, no register
// Lapas/Rutan, denda/subsider, uang pengganti/subsidernya. Jenis
// program + tanggal tahapan pidana dirender pemanggil di bagian yang
// sama (program turunan jenis layanan, bukan pilihan kedua).
const FIELD_PERKARA_LAYANAN_V168 = [
  ['lama_pidana', 'LamaPidana', 'Lama pidana', 'cth: 2 tahun 6 bulan'],
  ['asal', 'Asal', 'Asal Lapas/Rutan', 'Pilih / ketik Lapas/Rutan asal'],
  ['vonis', 'Vonis', 'Vonis pidana', 'cth: 2 tahun 6 bulan'],
  ['no_putusan', 'NoPutusan', 'Nomor putusan', 'Nomor putusan pengadilan'],
  ['tgl_putusan', 'TglPutusan', 'Tanggal putusan', '', 'date'],
  ['no_register_lapas_rutan', 'NoRegLapasRutan', 'No register Lapas/Rutan', 'Nomor register di Lapas/Rutan asal'],
  ['denda', 'Denda', 'Denda', 'cth: Rp5.000.000'],
  ['subsider_pidana', 'SubsiderPidana', 'Subsider pidana', 'cth: 3 bulan'],
  ['uang_pengganti', 'UangPengganti', 'Uang pengganti', 'cth: Rp10.000.000'],
  ['subsider_uang_pengganti', 'SubsiderUangPengganti', 'Subsider uang pengganti', 'cth: 6 bulan'],
];
const FIELD_PERKARA_TAMBAHAN_LAYANAN_V168 = [
  ['status_perkara_tambahan', 'StatusPerkaraTambahan', 'Status perkara tambahan', 'cth: Berjalan / Selesai'],
  ['perkara_tambahan_1', 'PerkaraTambahan1', 'Perkara tambahan 1', 'Nama perkara tambahan 1'],
  ['no_putusan_tambahan_1', 'NoPutusanTambahan1', 'Nomor putusan tambahan 1', 'Nomor putusan perkara tambahan 1'],
  ['tgl_putusan_tambahan_1', 'TglPutusanTambahan1', 'Tanggal putusan tambahan 1', '', 'date'],
  ['vonis_tambahan_1', 'VonisTambahan1', 'Vonis tambahan 1', 'cth: 1 tahun 6 bulan'],
  ['denda_tambahan_1', 'DendaTambahan1', 'Denda tambahan 1', 'cth: Rp5.000.000'],
  ['subsider_tambahan_1', 'SubsiderTambahan1', 'Subsider tambahan 1', 'cth: 3 bulan'],
  ['uang_pengganti_tambahan_1', 'UangPenggantiTambahan1', 'Uang pengganti tambahan 1', 'cth: Rp10.000.000'],
  ['subsider_uang_pengganti_tambahan_1', 'SubsiderUpTambahan1', 'Subsider uang pengganti tambahan 1', 'cth: 6 bulan'],
  ['perkara_tambahan_2', 'PerkaraTambahan2', 'Perkara tambahan 2', 'Nama perkara tambahan 2'],
  ['no_putusan_tambahan_2', 'NoPutusanTambahan2', 'Nomor putusan tambahan 2', 'Nomor putusan perkara tambahan 2'],
  ['tgl_putusan_tambahan_2', 'TglPutusanTambahan2', 'Tanggal putusan tambahan 2', '', 'date'],
  ['vonis_tambahan_2', 'VonisTambahan2', 'Vonis tambahan 2', 'cth: 1 tahun 6 bulan'],
  ['denda_tambahan_2', 'DendaTambahan2', 'Denda tambahan 2', 'cth: Rp5.000.000'],
  ['subsider_tambahan_2', 'SubsiderTambahan2', 'Subsider tambahan 2', 'cth: 3 bulan'],
  ['uang_pengganti_tambahan_2', 'UangPenggantiTambahan2', 'Uang pengganti tambahan 2', 'cth: Rp10.000.000'],
  ['subsider_uang_pengganti_tambahan_2', 'SubsiderUpTambahan2', 'Subsider uang pengganti tambahan 2', 'cth: 6 bulan'],
];
function simpanDraftPerkaraLayanan(el, sumber) {
  const kunci = el.dataset.perkara; if (!kunci) return;
  const nilai = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value;
  if (sumber === 'ubah' && UBAH_ASSIGN) { UBAH_ASSIGN.form.perkara = UBAH_ASSIGN.form.perkara || {}; UBAH_ASSIGN.form.perkara[kunci] = nilai; }
  else if (REGW) { REGW.layananForm.perkara = REGW.layananForm.perkara || {}; REGW.layananForm.perkara[kunci] = nilai; }
}
function perkaraLayananHTML(prefix, nilai, sumber) {
  const v = nilai || {};
  const isian = ([kunci, akhiran, label, contoh, tipe]) =>
    `<div><label>${label}</label><input id="${prefix}${akhiran}" data-perkara="${kunci}" type="${tipe || 'text'}" placeholder="${esc(contoh)}" value="${esc(v[kunci] || '')}"${kunci === 'asal' ? ' list="dl-lapas-rutan"' : ''} oninput="simpanDraftPerkaraLayanan(this,'${sumber}')"></div>`;
  const adaLain = !!(Number(v.perkara_lain) || String(v.perkara_lain_rincian || '').trim()
    || FIELD_PERKARA_TAMBAHAN_LAYANAN_V168.some(([kunci]) => String(v[kunci] || '').trim()));
  return `<div class="form-grid">
    ${isian(FIELD_PERKARA_LAYANAN_V168[0])}
    <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="${prefix}PerkaraLain" data-perkara="perkara_lain" ${adaLain ? 'checked' : ''} onchange="simpanDraftPerkaraLayanan(this,'${sumber}'); document.getElementById('${prefix}WrapPerkaraLain').classList.toggle('hidden', !this.checked)"> Perkara lain</label></div>
    <div id="${prefix}WrapPerkaraLain" class="${adaLain ? '' : 'hidden'} full"><label>Rincian perkara lain</label><input id="${prefix}PerkaraLainRincian" data-perkara="perkara_lain_rincian" placeholder="Uraian perkara lain yang sedang berjalan" value="${esc(v.perkara_lain_rincian || '')}" oninput="simpanDraftPerkaraLayanan(this,'${sumber}')">
      <div class="form-grid" style="margin-top:8px">${FIELD_PERKARA_TAMBAHAN_LAYANAN_V168.map(isian).join('')}</div>
      <p class="hint" style="margin-top:8px">Rincian perkara tambahan diisi bila perkara lebih dari satu.</p></div>
    ${pasalTindakFieldHTML(prefix, v.pasal || '', v.ref_tindak_pidana_id || '', catatanPerkaraLama(v))}
    ${FIELD_PERKARA_LAYANAN_V168.slice(1).map(isian).join('')}
  </div>`;
}
// Nilai perkara dari form Assign/Ubah Assign untuk dikirim ke server:
// kunci yang tampil di form dikirim apa adanya (prefill data lama,
// kosong = dikosongkan petugas); pasal satu field dari DOM.
function perkaraLayananBody(prefix, nilai) {
  const v = { ...(nilai || {}) };
  const elPasal = document.getElementById(prefix + 'Pasal');
  const elRef = document.getElementById(prefix + 'RefTpId');
  if (elPasal) v.pasal = elPasal.value.trim() || null;
  if (elRef) v.ref_tindak_pidana_id = elRef.value || null;
  for (const [kunci, akhiran] of [...FIELD_PERKARA_LAYANAN_V168, ...FIELD_PERKARA_TAMBAHAN_LAYANAN_V168]) {
    const el = document.getElementById(prefix + akhiran);
    if (el) v[kunci] = el.value.trim() || null;
  }
  const elLain = document.getElementById(prefix + 'PerkaraLain');
  if (elLain) v.perkara_lain = elLain.checked ? 1 : 0;
  const elRincian = document.getElementById(prefix + 'PerkaraLainRincian');
  if (elRincian) v.perkara_lain_rincian = elRincian.value.trim() || null;
  delete v.tindak_nama; delete v.perkara_utama; delete v.uu;
  return v;
}
// Prefill form perkara Assign dari data klien lama (tidak hilang saat
// klien lama di-assign layanan baru) + tahapan dari kedudukan terakhir.
function perkaraDariKlien(k) {
  if (!k) return {};
  const v = {};
  for (const [kunci] of [...FIELD_PERKARA_LAYANAN_V168, ...FIELD_PERKARA_TAMBAHAN_LAYANAN_V168]) v[kunci] = k[kunci] || '';
  v.perkara_lain = Number(k.perkara_lain) ? 1 : 0;
  v.perkara_lain_rincian = k.perkara_lain_rincian || '';
  v.pasal = k.pasal || ''; v.ref_tindak_pidana_id = k.ref_tindak_pidana_id || '';
  v.tindak_nama = k.tindak_nama || ''; v.perkara_utama = k.perkara_utama || ''; v.uu = k.uu || '';
  v.masa_pengawasan_bulan = k.masa_pengawasan_bulan || '';
  return v;
}
function catatanPerkaraLama(o) {
  if (!o) return '';
  const bagian = [];
  if (o.tindak_nama) bagian.push('Tindak pidana tercatat: ' + o.tindak_nama);
  if (o.perkara_utama) bagian.push('Perkara utama/juncto (data lama): ' + o.perkara_utama);
  if (o.uu) bagian.push('UU tercatat: ' + o.uu);
  return bagian.join(' • ');
}
function pasangAutocompletePasal(inputId, infoId, tindakId, hiddenId) {
  const inp = document.getElementById(inputId);
  if (!inp || inp.dataset.pasalBound) return;
  inp.dataset.pasalBound = '1';
  const dlId = inputId + '-dl';
  pastikanDatalist(dlId, []);
  inp.setAttribute('list', dlId);
  if (typeof jadikanDropdownSaran === 'function') jadikanDropdownSaran(inp); // v1.68 panel saran seragam
  const muatSaranPasal = async (q) => {
    const dl = document.getElementById(dlId);
    if (!dl) return;
    try {
      const d = await api('/api/ref-form/tindak-pidana?q=' + encodeURIComponent(q) + '&limit=' + (q ? 20 : 100) + '&untuk_form=1'); // v1.68 baris awal referensi ada yang tanpa pasal
      dl.innerHTML = (d.rows || []).filter(r => r.pasal).map(r => `<option value="Pasal ${esc(r.pasal || '')}${r.ayat ? ' ayat (' + esc(r.ayat) + ')' : ''} (${esc(r.undang_undang || '')})">${esc(labelRefTindakPidana(r))}</option>`).join('');
      if (typeof segarkanDropdownSaran === 'function') segarkanDropdownSaran(inp); // v1.68
    } catch (e) { console.warn('saran pasal gagal', e && e.message); }
  };
  // v1.68 — ketuk field langsung berisi daftar referensi (seperti
  // dropdown lain), bukan menunggu ketik dulu.
  inp.addEventListener('focus', () => { if (!inp.value.trim()) muatSaranPasal(''); });
  if (!inp.value.trim()) muatSaranPasal('');
  inp.addEventListener('input', () => debounced('pasal-' + inputId, () => {
    const q = inp.value.trim().replace(/^pasal\s+/i, '');
    muatSaranPasal(q);
  }, 300));
  inp.addEventListener('change', () => pilihPasalDariInput(inputId, infoId, tindakId, hiddenId));
}
async function pilihPasalDariInput(inputId, infoId, tindakId, hiddenId) {
  const inp = document.getElementById(inputId);
  const info = infoId ? document.getElementById(infoId) : null;
  if (!inp) return;
  const setInfo = t => { if (info) info.textContent = t; };
  const v = inp.value.trim();
  const m = v.match(/pasal\s+(\S+)\s*\(([^)]+)\)/i) || v.match(/^(\S+)\s*\(([^)]+)\)/);
  const pasal = m ? m[1] : v.replace(/^pasal\s+/i, '').split(/\s+/)[0];
  const uu = m ? m[2] : '';
  if (!pasal) { setInfo(''); return; }
  try {
    // v1.68 — satu field: bisa ketik nomor pasal atau nama tindak
    // pidana/perkara; nama persis dicocokkan ke baris referensi.
    const cariNama = !m && !/^\d/.test(pasal);
    const d = await api('/api/ref-form/tindak-pidana?q=' + encodeURIComponent(cariNama ? v : pasal) + '&limit=20&untuk_form=1');
    const rows = cariNama
      ? (d.rows || []).filter(r => [r.nama_baku, r.tindak_pidana, r.perkara].some(n => String(n || '').trim().toLowerCase() === v.toLowerCase()))
      : (d.rows || []).filter(r => String(r.pasal || '').toLowerCase() === pasal.toLowerCase());
    if (!rows.length) { setInfo('"' + v + '" tidak ada di referensi tindak pidana — disimpan apa adanya; hubungi Admin TU untuk melengkapinya.'); return; }
    const r = (uu && rows.find(x => (x.undang_undang || '').toLowerCase().includes(uu.toLowerCase()))) || rows[0];
    inp.value = `Pasal ${r.pasal}${r.ayat ? ' ayat (' + r.ayat + ')' : ''} ${r.undang_undang || ''}`.trim();
    if (hiddenId) { const h = document.getElementById(hiddenId); if (h) h.value = r.id; }
    if (tindakId) {
      const sel = document.getElementById(tindakId);
      if (sel && r.tindak_pidana) {
        if (sel.tagName === 'SELECT') {
          const cocok = [...sel.options].find(o => o.textContent.trim().toLowerCase() === String(r.tindak_pidana).trim().toLowerCase());
          if (cocok) sel.value = cocok.value;
        } else sel.value = r.tindak_pidana;
      }
    }
    setInfo(`Pasal ${r.pasal}${r.ayat ? ' ayat (' + r.ayat + ')' : ''} ${r.undang_undang || ''} → ${labelRefTindakPidana(r)}${rows.length > 1 ? ' — ada ' + rows.length + ' aturan untuk pasal ini; bila aturan salah, ketik "Pasal ' + r.pasal + ' (UU …)" lalu pilih lagi.' : ''}`);
  } catch (e) { setInfo(''); }
}
function opt(list, val, label) {
  const rows = list || [];
  // v1.68 — nilai lama yang tidak ada di daftar (referensi berubah/
  // belum termuat) tetap tampil terpilih, tidak hilang diam-diam.
  const keep = val !== undefined && val !== null && val !== '' && !rows.some(x => String(x.id) === String(val))
    ? `<option value="${esc(val)}" selected>${esc(val)}</option>` : '';
  return '<option value="">— Pilih —</option>' + keep + rows.map(x => `<option value="${x.id}" ${String(x.id) === String(val) ? 'selected' : ''}>${esc(x[label || 'nama'])}</option>`).join('');
}
// v1.68 — opsi select dari referensi nama (penerbit dsb): nilai lama
// di luar daftar tetap terpilih; daftar kosong berlabel jujur.
function opsiNamaRef(list, sel, placeholder) {
  const rows = list || [];
  const keep = sel && !rows.some(x => x.nama === sel) ? `<option selected>${esc(sel)}</option>` : '';
  if (!rows.length && !keep) return `<option value="">— daftar belum termuat, muat ulang halaman —</option>`;
  return `<option value="">${esc(placeholder || '— Pilih —')}</option>` + keep
    + rows.map(x => `<option ${sel === x.nama ? 'selected' : ''}>${esc(x.nama)}</option>`).join('');
}
// v1.48 — alamat cukup pilih kelurahan: kecamatan/kota/provinsi keluar
// otomatis dari referensi wilayah kelurahan terpilih.
function wilayahDariKelurahan(kelurahanId) {
  const kel = (REFS.kelurahan || []).find(x => String(x.id) === String(kelurahanId));
  if (!kel) return null;
  const kec = (REFS.kecamatan || []).find(x => String(x.id) === String(kel.kecamatan_id));
  const kota = kec ? (REFS.kota || []).find(x => String(x.id) === String(kec.kota_id)) : null;
  const prov = kota ? (REFS.provinsi || []).find(x => String(x.id) === String(kota.provinsi_id)) : null;
  return { kelurahan_id: kel.id, kelurahan: kel.nama, kecamatan_id: kec ? kec.id : null, kecamatan: kec ? kec.nama : '', kota_id: kota ? kota.id : null, kota: kota ? kota.nama : '', provinsi_id: prov ? prov.id : null, provinsi: prov ? prov.nama : '' };
}
function wilayahDariKelurahanNama(nama) {
  const kel = (REFS.kelurahan || []).find(x => String(x.nama || '').trim().toLowerCase() === String(nama || '').trim().toLowerCase());
  return kel ? wilayahDariKelurahan(kel.id) : null;
}
function wilayahOtomatisTeks(w) {
  if (!w) return 'Kecamatan, kota/kabupaten, dan provinsi terisi otomatis dari kelurahan.';
  return [w.kecamatan ? 'Kecamatan ' + w.kecamatan : '', w.kota, w.provinsi].filter(Boolean).join(' • ') || 'Kecamatan, kota/kabupaten, dan provinsi terisi otomatis dari kelurahan.';
}
function perbaruiWilayahOtomatis(selId, infoId) {
  const sel = document.getElementById(selId), info = document.getElementById(infoId);
  if (info) info.textContent = wilayahOtomatisTeks(sel ? wilayahDariKelurahan(sel.value) : null);
}
function perbaruiKecamatanPenjamin(p) {
  const kel = document.getElementById(p + 'Kelurahan'), info = document.getElementById(p + 'KecamatanInfo');
  const w = kel ? wilayahDariKelurahanNama(kel.value) : null;
  if (info) info.textContent = w && w.kecamatan ? 'Kecamatan ' + w.kecamatan + (w.kota ? ' • ' + w.kota : '') + (w.provinsi ? ' • ' + w.provinsi : '') : 'Kecamatan terisi otomatis dari kelurahan.';
}
function setPage(title, sub) { $('#pageTitle').textContent = title; $('#pageSub').textContent = sub || ''; }
// v2.04 (tambahan Fayhsa 18 Des 2026 21:20 WIB) — skeleton
// menyeluruh sehalaman konten + siluetnya mengikuti section
// halaman tujuan. Akar masalah sebelumnya: skeleton hanya
// kartu logo + 3 kartu pendek (logo + 3 x 3 garis) di puncak
// konten, jadi sisa halaman di bawahnya kosong (footer naik)
// atau konten baru yang render paralel bocor terlihat di
// bawah tumpukan skeleton selama durasi minimum 2 detik,
// lalu layout melompat saat overlay hilang; dan polanya
// generik sama untuk semua menu. Kini satu sumber skeleton()
// membangun siluet section per jenis halaman (kartu statistik,
// grafik, toolbar+tabel, tab, form/wizard, peta, profil/detail,
// daftar/agenda, matriks, panel pengaturan) di dalam wadah
// .skeleton-halaman setinggi area konten (CSS min-height
// se-viewport; overlay menutup sampai bawah layar), bahasa
// visualnya tetap seragam (warna .skeleton yang sama, mode
// gelap/terang + reduced-motion + cetak dari aturan existing).
const SKELETON_JENIS_MENU = {
  dashboard: 'beranda', 'tugas-saya': 'tugas', registrasi: 'tabel',
  'registrasi-wizard': 'wizard', klien: 'tabel-stat',
  perbaikan: 'tabel-stat', profil: 'profil', litmas: 'tabel-stat',
  pendampingan: 'tabel', anev: 'tab-tabel', sidang: 'tab-tabel',
  alur: 'grafik', monitoring: 'grafik', peta: 'peta',
  bimker: 'tab-tabel', pembimbingan: 'daftar', izin: 'tabel',
  pengawasan: 'daftar', tahap: 'tabel-stat', kelompok: 'tabel',
  pelanggaran: 'tabel', laporan: 'grafik', agenda: 'daftar',
  referensi: 'panel', users: 'tabel', 'hak-akses': 'matriks',
  fungsi: 'tab-tabel', 'admin-fonnte': 'panel', arsip: 'tabel-stat',
  'audit-log': 'tabel-stat', 'tugas-pk': 'tabel',
};
function skeletonJenisMenu(view, arg) {
  // Permukaan detail di bawah menu daftar memakai siluet detail.
  const adaArg = arg !== undefined && arg !== null && arg !== '';
  if (adaArg && ['registrasi', 'alur', 'izin', 'kelompok'].includes(view)) return 'detail';
  if (view === 'sidang' && adaArg && arg !== 'antrean' && arg !== 'jadwal') return 'detail';
  return SKELETON_JENIS_MENU[view] || 'umum';
}
function skeleton(n = 3, kartuOverlay = false, jenis = 'umum') {
  // v1.59 — loading logo brand Monalisa (contoh disetujui Fayhsa):
  // logo asli masuk + napas halus + sapuan cahaya emas berulang
  // jelas (reveal loop) + bilah progress, TANPA cincin/lingkaran
  // putih, di atas skeleton kartu. Logo memakai berkas yang sama
  // dengan sidebar/login (sudah ter-cache), mati total pada
  // prefers-reduced-motion (lihat style.css).
  // v1.62 — di atas logo itu dipasang particle portrait gaya
  // v1.55 persis (klarifikasi Fayhsa 15 Des 2026 02:20 WIB:
  // gaya sebelumnya yang keren, bukan efek baru): maks 220
  // partikel berkumpul membentuk mark Monalisa ±1.400ms lalu
  // memudar dan berhenti total. Pemicu sesudah skeleton masuk
  // dokumen; hanya skeleton loading dalam aplikasi, loading/
  // login awal v1.60 tidak diubah.
  // v1.81 — kartuOverlay: kartu yang sama dipakai overlay
  // loading klik menu (tampilkanLoadingMenu) supaya komposisi
  // kartu particle di atas + skeleton di bawahnya SATU sumber
  // dengan skeleton dashboard, seragam semua menu.
  const logo = `<div class="card loading-logo${kartuOverlay ? ' menu-loading-kartu' : ''}" role="status" aria-label="Memuat">
    <div class="loading-logo-mark logo-brand-anim"><img src="logo-mark.svg" alt=""><span class="logo-shine" aria-hidden="true"></span></div>
    <div class="loading-logo-teks"><b>MONALISA</b><p>Memuat data…</p>
    <div class="loading-progress" aria-hidden="true"><span></span></div></div></div>`;
  requestAnimationFrame(pasangParticleLogo);
  // --- Bahan siluet section (semua memakai .skeleton yang sama) ---
  const garis = (w, h = 14, mb = 8) => `<div class="skeleton" style="height:${h}px;width:${w};margin-bottom:${mb}px"></div>`;
  const judul = (w = '38%') => garis(w, 20, 14);
  const kartu = (isi, kelas = '') => `<div class="card kartu-skeleton ${kelas}">${isi}</div>`;
  const ulang = (jml, fn) => Array.from({ length: jml }, (_, i) => fn(i)).join('');
  const statRow = (jml = 4) => `<div class="skel-stat">${ulang(jml, () =>
    `<div class="card kartu-skeleton">${garis('55%', 12, 10)}${garis('70%', 28, 0)}</div>`)}</div>`;
  const toolbar = () => `<div class="skel-toolbar">${garis('34%', 38, 0)}${garis('18%', 38, 0)}${garis('18%', 38, 0)}<span class="skel-spacer"></span>${garis('14%', 38, 0)}</div>`;
  const tabel = (baris = 7) => kartu(judul('30%') + toolbar()
    + `<div class="skel-tabel-head">${ulang(5, () => garis('100%', 12, 0))}</div>`
    + ulang(baris, () => `<div class="skel-tabel-baris">${garis('100%', 14, 0)}${garis('82%', 14, 0)}${garis('64%', 14, 0)}${garis('46%', 14, 0)}${garis('58%', 14, 0)}</div>`)
    + `<div class="skel-pager">${garis('22%', 14, 0)}<span class="skel-spacer"></span>${garis('26%', 30, 0)}</div>`);
  const grafikBatang = () => kartu(judul('46%')
    + `<div class="skel-grafik">${[42, 68, 54, 86, 62, 96, 74, 58].map(h =>
      `<div class="skeleton skel-batang" style="height:${h}%"></div>`).join('')}</div>`
    + garis('62%', 12, 0));
  const grafikDonut = () => kartu(judul('52%')
    + `<div class="skel-donut-baris"><div class="skeleton skel-donut"></div><div class="skel-legenda">${ulang(4, () => garis('86%', 13, 12))}</div></div>`);
  const pipeline = () => kartu(judul('44%')
    + `<div class="skel-pipeline">${ulang(6, () =>
      '<span class="skeleton skel-pipe-dot"></span><span class="skeleton skel-pipe-garis"></span>')}<span class="skeleton skel-pipe-dot"></span></div>`
    + `<div class="skel-pipe-label">${ulang(7, () => garis('100%', 11, 0))}</div>`);
  const daftar = (baris = 6) => kartu(judul('36%') + ulang(baris, () =>
    `<div class="skel-daftar-baris"><div class="skeleton skel-avatar"></div><div class="skel-daftar-teks">${garis('58%', 15, 7)}${garis('82%', 12, 0)}</div>${garis('64px', 26, 0)}</div>`));
  const tabBar = () => `<div class="skel-tabs">${ulang(4, (_, i) => garis(i ? '15%' : '19%', 34, 0))}</div>`;
  const formKartu = (baris = 4) => kartu(judul('34%')
    + `<div class="skel-form">${ulang(baris * 2, () =>
      `<div>${garis('42%', 12, 8)}${garis('100%', 38, 0)}</div>`)}</div>`
    + `<div class="skel-pager"><span class="skel-spacer"></span>${garis('110px', 38, 0)}${garis('140px', 38, 0)}</div>`);
  const stepper = () => `<div class="skel-stepper">${ulang(4, () =>
    '<span class="skeleton skel-step-dot"></span><span class="skel-step-teks">'
    + garis('72px', 12, 0) + '</span><span class="skeleton skel-pipe-garis"></span>')}</div>`;
  const kepalaProfil = () => kartu(`<div class="skel-profil-head"><div class="skeleton skel-avatar-besar"></div>`
    + `<div class="skel-daftar-teks">${garis('46%', 24, 10)}${garis('64%', 14, 12)}`
    + `<div class="skel-chips">${ulang(4, () => garis('92px', 26, 0))}</div></div></div>`);
  const kvKartu = () => kartu(judul('32%') + `<div class="skel-kv">${ulang(6, () =>
    garis('68%', 13, 0) + garis('88%', 13, 0))}</div>`);
  const petaKartu = () => kartu(judul('42%') + toolbar()
    + '<div class="skeleton skel-peta"></div>'
    + `<div class="skel-chips" style="margin-top:14px">${ulang(5, () => garis('104px', 24, 0))}</div>`);
  const matriks = () => kartu(judul('36%') + toolbar()
    + `<div class="skel-tabel-head">${ulang(6, () => garis('100%', 12, 0))}</div>`
    + ulang(8, () => `<div class="skel-matriks-baris">${garis('100%', 14, 0)}${ulang(5, () => '<span class="skeleton skel-kotak"></span>')}</div>`));
  // Pengisi bawah: section terakhir memanjang mengisi sisa
  // tinggi wadah, jadi tidak ada celah kosong di bawah skeleton.
  const pengisi = kartu(judul('28%') + ulang(4, () => garis('92%', 13, 12)) + garis('64%', 13, 0), 'skel-pengisi');
  const duaKolom = (a, b) => `<div class="skel-dua">${a}${b}</div>`;
  // v2.20 — Beranda PK tanpa seksi Alur Proses Bisnis (permintaan
  // Fayhsa 19 Des 2026): siluet pipeline juga tidak tampil untuk PK
  // (peran persis 'PK', definisi dashboard existing), supaya tidak
  // ada kartu kosong/lubang; peran lain persis seperti sebelumnya.
  const berandaPK = !!(typeof ME !== 'undefined' && ME && ME.peran === 'PK');
  const SECTION = {
    beranda: () => statRow(4) + duaKolom(grafikDonut(), grafikBatang()) + (berandaPK ? '' : pipeline()) + duaKolom(daftar(4), daftar(4)),
    'tabel-stat': () => statRow(4) + tabel(7),
    tabel: () => tabel(8),
    'tab-tabel': () => tabBar() + tabel(7),
    tugas: () => toolbar() + daftar(7),
    daftar: () => statRow(3) + daftar(6) + daftar(4),
    grafik: () => statRow(4) + pipeline() + duaKolom(grafikBatang(), grafikDonut()) + tabel(5),
    peta: () => petaKartu() + duaKolom(daftar(4), tabel(4)),
    wizard: () => stepper() + formKartu(4),
    profil: () => kepalaProfil() + tabBar() + duaKolom(kvKartu(), daftar(4)),
    detail: () => kepalaProfil() + duaKolom(kvKartu(), daftar(5)) + tabel(4),
    panel: () => duaKolom(formKartu(3), kvKartu()) + tabel(5),
    matriks: () => matriks(),
    umum: () => statRow(3) + tabel(7),
  };
  const section = (SECTION[jenis] || SECTION.umum)();
  return `<div class="skeleton-halaman" data-skeleton-jenis="${jenis}">${logo}`
    + `<div class="skeleton-section" aria-hidden="true">${section}${pengisi}</div></div>`;
}
// v2.05 — skeleton per section untuk section yang datanya tiba
// bertahap sesudah kerangka halaman tampil (Profil 360, Laporan,
// Monitoring, Peta, Admin Fonnte, tab Bimker/Pembimbingan/
// Pengawasan, daftar tabel, dsb.). Satu aturan: skeleton section
// hanya tampil sebelum data section itu tampil; loader section
// mengganti isi wadahnya (innerHTML) begitu data tiba, jadi
// skeleton section itu hilang di frame yang sama dengan data
// aslinya, dan section lain yang belum tiba tetap skeleton.
// Bahan .skeleton yang sama (shimmer, gelap, reduced-motion,
// cetak disembunyikan); BUKAN .skeleton-halaman, jadi gerbang
// overlay menu tidak tertahan section yang masih memuat.
function skeletonSection(jenis = 'daftar') {
  const garis = (w, h = 13, mb = 9) => `<div class="skeleton" style="height:${h}px;width:${w};margin-bottom:${mb}px"></div>`;
  const ulang = (jml, fn) => Array.from({ length: jml }, (_, i) => fn(i)).join('');
  const ISI = {
    daftar: () => ulang(4, () =>
      `<div class="skel-daftar-baris"><div class="skeleton skel-avatar"></div><div class="skel-daftar-teks">${garis('56%', 15, 7)}${garis('82%', 12, 0)}</div>${garis('64px', 26, 0)}</div>`),
    tabel: () => `<div class="skel-tabel-head">${ulang(5, () => garis('100%', 12, 0))}</div>`
      + ulang(5, () => `<div class="skel-tabel-baris">${garis('100%', 14, 0)}${garis('82%', 14, 0)}${garis('64%', 14, 0)}${garis('46%', 14, 0)}${garis('58%', 14, 0)}</div>`),
    panel: () => garis('42%', 18, 12) + garis('92%') + garis('86%') + garis('64%', 13, 0),
    peta: () => '<div class="skeleton skel-peta skel-peta-inline"></div>',
    grafik: () => `<div class="skel-grafik skel-grafik-inline">${[42, 68, 54, 86, 62, 96, 74, 58].map(h =>
      `<div class="skeleton skel-batang" style="height:${h}%"></div>`).join('')}</div>`,
  };
  const isi = (ISI[jenis] || ISI.daftar)();
  return `<div class="skel-section-inline" data-skeleton-section="${jenis}" role="status" aria-label="Memuat">${isi}</div>`;
}
// v1.62 — particle portrait logo loading dalam aplikasi, gaya
// v1.55 persis (klarifikasi Fayhsa 15 Des 2026 02:20 WIB):
// partikel kecil berkumpul membentuk mark segi enam+M Monalisa di
// atas logo biasa, lalu memudar. Ringan di HP: maks 220 partikel,
// canvas 2D sekali jalan ±1.400ms (v2.03, dari ±900ms), DPR dibatasi 1,5, berhenti total
// (cancelAnimationFrame + canvas dibuang) saat selesai / elemen
// lepas dari dokumen, mati pada prefers-reduced-motion, dan
// sampling logo gagal = fallback logo biasa tanpa error. Logo di
// bawahnya tetap tampil selama animasi, jadi loading tidak pernah
// tertahan. Hanya skeleton dashboard/dalam aplikasi — overlay
// loading setelah login v1.60/v2.06 dan logo sidebar tidak diubah.
const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400; // v2.03: 900 -> 1400
function efekParticleLogo(wadah) {
  if (!wadah || !wadah.dataset || wadah.dataset.partikel
    || typeof wadah.getBoundingClientRect !== 'function') return;
  const rect = wadah.getBoundingClientRect();
  if (!rect.width || !wadah.offsetParent) return; // tersembunyi: coba lagi saat tampil
  wadah.dataset.partikel = '1';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let canvas = null, raf = null;
  const berhenti = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (canvas) canvas.remove();
  };
  try {
    const imgLogo = new Image();
    imgLogo.onload = () => {
      try {
        if (!wadah.isConnected) return;
        // Sampling piksel logo pada kanvas kecil 56x56 saja.
        const S = 56;
        const contoh = document.createElement('canvas');
        contoh.width = S; contoh.height = S;
        const cctx = contoh.getContext('2d');
        if (!cctx) return;
        cctx.drawImage(imgLogo, 0, 0, S, S);
        const data = cctx.getImageData(0, 0, S, S).data;
        const titik = [];
        for (let y = 0; y < S; y += 2) {
          for (let x = 0; x < S; x += 2) {
            if (data[(y * S + x) * 4 + 3] > 90) titik.push([x, y]);
          }
        }
        if (titik.length < 24) return; // sampling gagal: logo biasa saja
        // Acak + batasi jumlah partikel.
        for (let i = titik.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [titik[i], titik[j]] = [titik[j], titik[i]];
        }
        const terpilih = titik.slice(0, PARTIKEL_MAKS);
        canvas = document.createElement('canvas');
        canvas.className = 'particle-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const sisi = Math.round(rect.width) + 36;
        canvas.width = Math.round(sisi * dpr);
        canvas.height = Math.round(sisi * dpr);
        wadah.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        if (!ctx) { berhenti(); return; }
        ctx.scale(dpr, dpr);
        const warna = ['#0B1F3A', '#133C7E', '#C9A227'];
        const skala = rect.width / S;
        const partikel = terpilih.map(([x, y], i) => {
          const sudut = Math.random() * Math.PI * 2;
          const jarak = 24 + Math.random() * 30;
          const tx = 18 + x * skala, ty = 18 + y * skala;
          return {
            tx, ty,
            x: tx + Math.cos(sudut) * jarak, y: ty + Math.sin(sudut) * jarak,
            ukuran: 1.6 + Math.random() * 1.8, warna: warna[i % warna.length],
          };
        });
        const t0 = performance.now();
        const langkah = (now) => {
          if (!wadah.isConnected) { berhenti(); return; }
          const p = Math.min((now - t0) / PARTIKEL_DURASI, 1);
          const e = 1 - Math.pow(1 - p, 3); // easeOutCubic: berkumpul halus
          ctx.clearRect(0, 0, sisi, sisi);
          ctx.globalAlpha = p < 0.75 ? 0.95 : 0.95 * (1 - (p - 0.75) / 0.25);
          for (const pt of partikel) {
            ctx.fillStyle = pt.warna;
            ctx.fillRect(pt.x + (pt.tx - pt.x) * e, pt.y + (pt.ty - pt.y) * e,
              pt.ukuran, pt.ukuran);
          }
          if (p < 1) raf = requestAnimationFrame(langkah);
          else berhenti();
        };
        raf = requestAnimationFrame(langkah);
      } catch (e) { berhenti(); }
    };
    imgLogo.onerror = () => { /* fallback logo biasa */ };
    imgLogo.src = 'logo-mark.svg';
  } catch (e) { berhenti(); }
}
function pasangParticleLogo() {
  // v1.62: hanya skeleton loading dalam aplikasi. Logo login
  // v1.60 sengaja tidak ikut (beda dari cakupan v1.55).
  // v1.80 — bila overlay loading menu sedang tampil, particle
  // hanya di kartu overlay itu (skeleton di bawahnya tidak ikut,
  // supaya tidak dobel canvas/animasi).
  const markOverlay = document.querySelector('#menuLoading.tampil .loading-logo-mark');
  if (markOverlay) { efekParticleLogo(markOverlay); return; }
  document.querySelectorAll('.loading-logo-mark')
    .forEach(efekParticleLogo);
}
// v1.80 (tambahan Fayhsa 16 Des 2026 malam) — animasi loading
// tiap menu diklik, seperti dashboard: kartu particle portrait
// logo MONALISA + "Memuat data…" + bilah progress yang sama
// persis dengan skeleton(). Akar masalahnya: skeleton() memang
// sudah dipasang semua menu di show(), tetapi menu yang datanya
// cepat (lokal/cache) selesai render sebelum satu frame pun
// terlukis, jadi animasinya tidak pernah terlihat — dashboard
// terlihat hanya karena muatnya lebih lama. Kini show() (satu
// pintu navigasi) menampilkan overlay kartu yang sama saat menu
// diklik / pindah menu, konten tetap render paralel di bawahnya,
// dan overlay hilang saat konten siap dengan durasi minimum
// singkat supaya particle sempat terlihat (650ms di v1.80/v1.81;
// v1.89 diturunkan ke 300ms; v2.03 dinaikkan lagi ke 2.000ms
// atas permintaan Fayhsa — loading sesudah login dibuat agak
// lama seperti loading sebelum login, supaya satu siklus
// animasi penuh selesai dulu (particle portrait 1.400ms, logo
// masuk 1,5 dtk, sapuan logo pertama selesai +-1,93 dtk, bilah
// progress satu siklus 1,6 dtk); konten tetap
// render paralel di bawah overlay dan overlay pointer-events
// none, jadi tidak terasa macet/menghalangi). Overlay
// pointer-events:none (tidak menghalangi klik/scroll), maks
// 8 detik (tidak pernah menahan tampilan), token urutan supaya
// klik menu beruntun tidak saling menyembunyikan, dan tidak
// tampil selama overlay loading setelah login masih ada (LOADING_HIDDEN, v2.06)
// supaya tidak dobel. prefers-reduced-motion: tanpa durasi
// minimum + particle/shine mati (CSS + efekParticleLogo).
// v1.81 (Fayhsa 16 Des 2026 malam) — kartu loading menu di
// bagian atas area konten seperti skeleton dashboard, bukan
// di tengah layar: posisikanLoadingMenu mengukur topbar
// (sticky) + main (padding + lebar konten) lalu menempelkan
// kartu persis di tempat kartu skeleton dashboard berada,
// selebar konten. Tetap fixed supaya terlihat walau halaman
// sedang tergulir (klik menu lalu scroll ke atas v1.78);
// diukur ulang satu frame sesudah tampil, sesudah scroll
// direset showIsi. Gagal ukur = cadangan CSS di style.css.
// v2.05 — TIDAK ada lagi durasi minimum overlay di atas data:
// minimum 2.000ms v2.03 membuat skeleton tetap menindih halaman
// yang datanya sudah render (keluhan Fayhsa 18 Des 2026 malam,
// kasus Peta: tabel Jumlah per kecamatan sudah muncul, skeleton
// masih di atasnya karena renderPeta masih menunggu Leaflet/
// GeoJSON dan overlay ditahan minimum). Kini overlay hilang di
// frame yang sama saat konten asli menggantikan skeleton inline
// (pantauKontenSiapV205), atau saat render selesai, mana yang
// lebih dulu; maks 8 detik tetap jaring pengaman. Animasi login
// v2.02-v2.04 tidak berubah; overlay loading beranimasi penuh
// pindah ke sesudah login sejak v2.06 (bukan lagi buka page).
const MENU_LOADING_MAKS_MS = 8000;
let menuLoadingSeq = 0;
function posisikanLoadingMenu(ov) {
  try {
    if (!ov || !ov.style || typeof document.querySelector !== 'function') return;
    // v2.04 — overlay menutup SELURUH kolom konten (.app-main:
    // padding main + footer ikut tertutup) dari bawah topbar
    // sampai bawah layar (bottom:0 di CSS), bukan hanya
    // tumpukan kartu di puncak konten; siluet skeleton di
    // dalamnya tetap selebar konten main (padding overlay +
    // maks 1124px di CSS, persis geometri main 1180-56).
    const kolom = document.querySelector('.app-main')
      || document.querySelector('.app-main main');
    const topbar = document.querySelector('.topbar');
    if (!kolom || !topbar || typeof kolom.getBoundingClientRect !== 'function'
      || typeof topbar.getBoundingClientRect !== 'function') return;
    const rKolom = kolom.getBoundingClientRect();
    const rTop = topbar.getBoundingClientRect();
    if (!rKolom.width) return;
    ov.style.top = Math.round(rTop.bottom) + 'px';
    ov.style.left = Math.round(rKolom.left) + 'px';
    ov.style.width = Math.round(rKolom.width) + 'px';
    ov.style.bottom = '0px'; // v2.05 — tegaskan sampai bawah layar
    ov.style.height = 'auto';
  } catch (e) { /* posisi cadangan CSS tetap dipakai */ }
}
let menuLoadingPengamatV205 = null;
function hentikanPantauKontenV205() {
  if (menuLoadingPengamatV205) { try { menuLoadingPengamatV205.disconnect(); } catch (e) {} }
  menuLoadingPengamatV205 = null;
}
// v2.05 — gerbang konten asli: overlay hanya boleh tampil
// sebelum data halaman tujuan tampil. showIsi mengganti simpul
// #appView (dataset.navSeq baru) lalu memasang skeleton inline;
// begitu isi #appView baru itu bukan lagi .skeleton-halaman
// (kerangka + data section pertama sudah render — mis. Peta:
// panel + tabel kecamatan tampil selagi Leaflet/GeoJSON masih
// dimuat, Monitoring: pipeline/tabel tampil selagi library
// grafik + daftar alur dimuat, Profil/Laporan/Admin Fonnte:
// kerangka tampil selagi section-nya memuat), overlay hilang
// seketika di frame yang sama, tidak menunggu render async
// sisanya selesai dan tidak ditahan durasi minimum. Konten
// halaman lama (navSeq belum berganti) tidak memicu gerbang.
function pantauKontenSiapV205(seq, navSeqAwal) {
  hentikanPantauKontenV205();
  if (typeof MutationObserver === 'undefined' || !document.body) return;
  const cek = () => {
    if (seq !== menuLoadingSeq) { hentikanPantauKontenV205(); return; }
    const v = document.getElementById('appView');
    if (!v || Number(v.dataset.navSeq || 0) === navSeqAwal) return;
    if (!v.children || !v.children.length) return;
    if (v.querySelector && v.querySelector('.skeleton-halaman')) return;
    sembunyikanLoadingMenu(seq);
  };
  menuLoadingPengamatV205 = new MutationObserver(cek);
  menuLoadingPengamatV205.observe(document.body, { childList: true, subtree: true });
}
function tampilkanLoadingMenu(jenis) {
  const seq = ++menuLoadingSeq;
  const navSeqAwal = typeof NAV_SEQ !== 'undefined' ? NAV_SEQ : 0;
  let ov = document.getElementById('menuLoading');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'menuLoading';
    ov.setAttribute('role', 'status');
    ov.setAttribute('aria-label', 'Memuat');
    document.body.appendChild(ov);
  }
  // Kartu segar tiap navigasi: particle portrait jalan lagi.
  // v1.81 — isi overlay = skeleton() satu sumber dengan
  // skeleton inline tiap menu (kartu particle di atas +
  // siluet section di bawahnya); v2.04 siluetnya mengikuti
  // section menu tujuan dan menutup sehalaman konten, jadi
  // konten yang render paralel di bawahnya tidak bocor
  // terlihat selama durasi minimum.
  ov.innerHTML = skeleton(3, true, jenis || 'umum');
  posisikanLoadingMenu(ov); // v1.81 — di atas konten, bukan tengah layar
  ov.classList.add('tampil');
  pantauKontenSiapV205(seq, navSeqAwal); // v2.05 — hilang saat data tampil
  requestAnimationFrame(() => {
    if (seq === menuLoadingSeq) posisikanLoadingMenu(ov);
    pasangParticleLogo();
  });
  setTimeout(() => sembunyikanLoadingMenu(seq), MENU_LOADING_MAKS_MS);
  return { seq, mulai: Date.now() };
}
function sembunyikanLoadingMenu(seq) {
  if (seq !== menuLoadingSeq) return; // navigasi lebih baru yang berhak
  hentikanPantauKontenV205();
  const ov = document.getElementById('menuLoading');
  // v2.05 — hilang seketika (tanpa fade di atas data) dan isi
  // skeleton dibuang dari dokumen, jadi tidak ada skeleton
  // tersisa menindih data yang sudah tampil.
  if (ov) { ov.classList.remove('tampil'); ov.innerHTML = ''; }
}
function selesaiLoadingMenu(sesi) {
  // v2.05 — render selesai = data tampil: overlay hilang saat
  // itu juga, tanpa durasi minimum (lihat MENU_LOADING_MAKS_MS).
  sembunyikanLoadingMenu(sesi.seq);
}
// v2.05 — ukuran layar berubah selagi overlay tampil: ukur ulang
// geometri kolom konten supaya overlay tetap sehalaman konten.
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('resize', () => {
    const ov = document.getElementById('menuLoading');
    if (ov && ov.classList.contains('tampil')) posisikanLoadingMenu(ov);
  });
}
// v1.60 — animasi logo brand overlay loading persis contoh yang
// disetujui Fayhsa (koreksi 15 Des 2026: TIDAK oval): logo putih
// M segi enam transparan (logo-mark-putih.svg) masuk
// scale+blur overshoot + napas + glow emas (CSS
// .loading-brand-logo) dan sapuan cahaya reveal loop bermask
// siluet logo yang sama (kelas logo-shine-brand, overlay loading).
// Reduced-motion: logo
// statis, shine + partikel disembunyikan (style.css + di bawah).
// Logo sidebar TIDAK diubah (penegasan Fayhsa) — shine
// dashboard tetap .logo-shine bermask logo-mark.svg di
// skeleton(); particle portrait v1.62 hanya menumpang di atas
// skeleton itu; overlay loading tetap persis v1.60 (sejak v2.06
// hanya sesudah login), login layout v8 v1.90.
// v1.90 — shine logo kepala login v1.60 dibuang:
// logo M kini di chip kartu layout v8 tanpa shine; shine overlay
// loading + skeleton dashboard tidak berubah.
function animateCounters(root) {
  // v1.55 — count-up angka dashboard sekali saja per elemen saat
  // tampil (penanda dataset), format ribuan id-ID; reduced-motion
  // langsung angka akhir tanpa animasi.
  (root || document).querySelectorAll('[data-count]').forEach(el => {
    if (el.dataset.sudahHitung) return;
    el.dataset.sudahHitung = '1';
    const target = Number(el.dataset.count) || 0;
    const fmt = (x) => Math.round(x).toLocaleString('id-ID');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(target); return; }
    const t0 = performance.now(), dur = 750;
    const step = now => { const p = Math.min((now - t0) / dur, 1); el.textContent = fmt(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* v2.01 — animasi gulir ringan: kartu (.card/.stat di #appView)
   yang masih di bawah layar muncul halus (fade + naik kecil)
   saat digulir masuk. Ringan di HP: IntersectionObserver (tanpa
   pendengar scroll, tanpa library baru), hanya opacity/transform,
   sekali tampil tidak berulang. Kartu yang sudah terlihat saat
   render tidak disentuh (animasi masuk existing tetap jalan);
   kartu di dalam kartu, kartu loading/skeleton, modal, dropdown,
   sidebar, dan login di luar cakupan (pemindaian hanya #appView).
   prefers-reduced-motion = tanpa animasi sama sekali, termasuk
   bila diaktifkan selagi aplikasi terbuka. Bila observer tidak
   ada/gagal, tidak ada kartu yang disembunyikan — konten tampil
   apa adanya seperti sebelumnya. Dipanggil dari rapikanUI()
   (MutationObserver existing, debounce 30ms) supaya render menu,
   tab, filter, dan tambahan async ikut tercakup tanpa pemindaian
   baru; kartu yang sudah diproses ditandai dataset dan dilewati. */
let GULIR_OBSERVER_V201 = null;
let GULIR_MQ_V201 = null;
function gulirKurangGerakV201() {
  try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  catch (e) { return true; }
}
function tampilkanGulirV201(el, urutan) {
  if (GULIR_OBSERVER_V201) GULIR_OBSERVER_V201.unobserve(el);
  el.style.transitionDelay = Math.min(urutan || 0, 4) * 70 + 'ms'; // v2.04 jeda urutan 45 -> 70ms
  el.classList.add('gulir-tampil');
  // Sesudah transisi selesai kelas dilepas supaya transisi hover
  // kartu kembali seperti semula; anim-in sudah dicopot saat
  // disiapkan, jadi tidak ada animasi masuk yang terpicu ulang.
  setTimeout(() => {
    el.classList.remove('gulir-siap', 'gulir-tampil');
    el.style.transitionDelay = '';
  }, 1250); // v2.04 sesudah transisi .7 dtk + jeda maks 280ms
}
function siapkanAnimasiGulirV201(akar) {
  try {
    if (!akar || typeof IntersectionObserver === 'undefined' || gulirKurangGerakV201()) return;
    if (!GULIR_OBSERVER_V201) {
      GULIR_OBSERVER_V201 = new IntersectionObserver((entri) => {
        let urutan = 0;
        for (const e of entri) {
          // Sudah masuk layar, atau sudah terlewati di atas layar
          // (pulih posisi scroll / lompat jauh): tampilkan, jangan
          // sampai ada kartu tertinggal tersembunyi.
          if (e.isIntersecting || (e.boundingClientRect && e.boundingClientRect.bottom < 0)) {
            tampilkanGulirV201(e.target, urutan++);
          }
        }
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }); // v2.04 pemicu lebih dalam supaya geraknya terlihat
      if (window.matchMedia && !GULIR_MQ_V201) {
        GULIR_MQ_V201 = matchMedia('(prefers-reduced-motion: reduce)');
        const saatBerubah = (ev) => {
          if (!ev.matches) return;
          document.querySelectorAll('#appView .gulir-siap:not(.gulir-tampil)')
            .forEach(el => tampilkanGulirV201(el, 0));
        };
        if (GULIR_MQ_V201.addEventListener) GULIR_MQ_V201.addEventListener('change', saatBerubah);
      }
    }
    const tinggiLayar = window.innerHeight || 0;
    akar.querySelectorAll('.card, .stat').forEach(el => {
      if (el.dataset.gulirV201) return;
      el.dataset.gulirV201 = '1';
      if (el.classList.contains('loading-logo')) return;
      if (el.classList.contains('kartu-skeleton')) return; // v2.04 — siluet skeleton tidak ikut animasi gulir
      if (el.querySelector(':scope > .skeleton')) return;
      if (el.parentElement && el.parentElement.closest('.card, .stat')) return;
      // Hanya kartu yang sepenuhnya di bawah layar yang disiapkan;
      // yang sudah terlihat (atau tersembunyi di tab nonaktif,
      // rect nol) tampil seperti biasa tanpa disembunyikan.
      if (el.getBoundingClientRect().top < tinggiLayar) return;
      el.classList.remove('anim-in', 'anim-in-1', 'anim-in-2', 'anim-in-3', 'anim-in-4', 'anim-in-5');
      el.classList.add('gulir-siap');
      GULIR_OBSERVER_V201.observe(el);
    });
  } catch (e) {
    // Observer gagal: bersihkan keadaan siap supaya tidak ada
    // konten yang tertinggal tersembunyi.
    try {
      akar.querySelectorAll('.gulir-siap:not(.gulir-tampil)')
        .forEach(el => el.classList.remove('gulir-siap'));
    } catch (e2) { /* konten tetap tampil apa adanya */ }
  }
}

/* ---------- Router ---------- */
// v1.80 — pembungkus show(): animasi loading menu (lihat
// tampilkanLoadingMenu) untuk klik menu sidebar (opts.menu,
// termasuk menu yang sedang aktif) dan pindah menu apa pun
// (drill-down/detail/kembali/history). Render ulang menu yang
// sama (tab, refresh sesudah simpan) tidak memakai overlay —
// skeleton inline tetap seperti sebelumnya. Overlay loading
// setelah login masih tampil (LOADING_HIDDEN false, mis.
// dashboard pertama dari start()) = tanpa overlay menu, tidak
// dobel (v2.06).
async function show(view, arg, opts) {
  const klikMenu = !!(opts && opts.menu);
  const sesi = (ME && LOADING_HIDDEN && (klikMenu || view !== CUR_VIEW))
    ? tampilkanLoadingMenu(skeletonJenisMenu(view, arg)) : null;
  try { return await showIsi(view, arg, opts); }
  finally { if (sesi) selesaiLoadingMenu(sesi); }
}
async function showIsi(view, arg, opts) {
  // v1.79 — alamat lama menu Antrean (#/antrian-tpp, entri history
  // lama, tautan lama) diarahkan ke tab Antrean menu Sidang TPP
  // gabungan; hash baru #/sidang/antrean | #/sidang/jadwal, detail
  // jadwal tetap #/sidang/<id>.
  if (view === 'antrian-tpp') { view = 'sidang'; arg = 'antrean'; }
  if (view === 'sidang' && (arg === undefined || arg === null || arg === '')) arg = 'antrean';
  // v1.59 — alamat hash menu admin tidak membuka menu di luar hak
  // peran (PK mengetik #/users dst. diarahkan ke Beranda; API-nya
  // sendiri tetap 403 di server).
  if (ME && ['users', 'hak-akses', 'fungsi', 'admin-fonnte', 'arsip', 'audit-log'].includes(view)
    && !navItems().some(([k]) => k === view)) {
    toast('Menu itu di luar hak akses peran Anda.', 'err');
    if (view !== 'dashboard') return show('dashboard');
  }
  // v1.65 — alamat langsung Tugas Saya untuk non-PK diarahkan sopan
  // ke Beranda; pejabat melihat tugas lewat menu Tugas PK.
  if (ME && view === 'tugas-saya' && !bisaTugasSaya()) {
    toast('Menu Tugas Saya khusus PK. Tugas PK bisa dilihat lewat menu Tugas PK.', 'err');
    return show('dashboard');
  }
  // v1.20.3 — token navigasi + ganti simpul #appView. Tiap pindah menu menaikkan
  // NAV_SEQ dan simpul #appView lama diganti simpul baru (id/kelas sama) yang dicap
  // token ini. Render async yang masih memegang simpul lama menulis ke pohon yang
  // sudah lepas dari dokumen — tidak terlihat. Kode yang menyentuh dokumen langsung
  // (Leaflet/Chart/profil) dijaga token di bawah; situs re-render pasca-mutasi
  // dijaga CUR_VIEW.
  const mySeq = ++NAV_SEQ;
  toggleSidebar(false);
  // v1.53 — pengelola scroll: simpan posisi layar kini; kembali dari
  // detail ke daftar memulihkan posisi daftar itu sesudah render;
  // selain itu halaman baru mulai dari atas seketika.
  // v1.78 — pemulihan HANYA untuk tombol "← Kembali" (opts.kembali)
  // dan Back/Forward browser (opts.dariHistory). Klik menu sidebar
  // (opts.menu) selalu paling atas dan menjadi akar tumpukan baru,
  // walau menu itu pernah dibuka / sedang aktif; navigasi maju baru
  // lain (drill-down, tombol ke menu lain, buka detail) juga paling
  // atas walau tujuannya pernah dilewati.
  const keyBaru = navKey(view, arg);
  const klikMenu = !!(opts && opts.menu);
  const tombolKembali = !!(opts && opts.kembali);
  const dariHistory = !!(opts && opts.dariHistory) || NAV_DARI_HISTORY;
  if (!klikMenu && NAV_KEY_KINI && NAV_KEY_KINI !== keyBaru) {
    const atas = NAV_STACK[NAV_STACK.length - 1];
    if (atas && atas.key === NAV_KEY_KINI) atas.scrollY = window.scrollY || 0;
    else NAV_STACK.push({ key: NAV_KEY_KINI, scrollY: window.scrollY || 0 });
  }
  let scrollPulih = null;
  if (klikMenu) {
    NAV_STACK = [];
  } else {
    const idxKembali = NAV_STACK.map(x => x.key).lastIndexOf(keyBaru);
    if (idxKembali >= 0 && keyBaru !== NAV_KEY_KINI) {
      if (tombolKembali || dariHistory) scrollPulih = NAV_STACK[idxKembali].scrollY || 0;
      NAV_STACK = NAV_STACK.slice(0, idxKembali);
    }
  }
  NAV_KEY_KINI = keyBaru;
  // v1.59 — catat ke riwayat browser (kecuali navigasi ini sendiri
  // datang dari Back/Forward); scroll tujuan dari entri history
  // menang atas tumpukan internal v1.53.
  if (!dariHistory) navCatatHistory(view, arg, keyBaru);
  if (opts && opts.dariHistory && typeof opts.scrollY === 'number') scrollPulih = opts.scrollY;
  scrollKeAtasInstant();
  if (scrollPulih !== null) pulihkanScrollDaftar(scrollPulih, mySeq);
  hancurkanGrafikMonitoring(); // v1.18 — buang instance Chart halaman lama (anti bocor).
  hancurkanPeta(); // v1.20 — buang instance Leaflet halaman lama.
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  const vLama = document.getElementById('appView');
  const v = vLama.cloneNode(false); // salin id/kelas, tanpa anak.
  v.dataset.navSeq = mySeq;
  vLama.replaceWith(v);
  CUR_VIEW = view;
  // v1.78 — tegaskan paling atas sesudah konten lama diganti, supaya
  // perubahan tinggi konten tidak menyisakan posisi lama.
  if (scrollPulih === null) scrollKeAtasInstant();
  if (view === 'dashboard') { setPage('Beranda', ''); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderDashboard(v); return; }
  if (view === 'klien') { setPage('Daftar Klien', 'Daftar klien — registrasi lewat menu Registrasi'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderKlien(v); return; }
  if (view === 'perbaikan') { setPage('Data Perlu Perbaikan', 'Baris impor untuk diverifikasi'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPerbaikan(v); return; }
  if (view === 'registrasi') { if (arg) { setPage('Detail Registrasi', 'Registrasi, klien, penjamin & layanan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderRegistrasiDetail(v, arg); return; } setPage('Registrasi', 'Antrean penerimaan & penunjukan PK'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderRegistrasi(v); return; }
  if (view === 'registrasi-wizard') { setPage('Wizard Registrasi', 'Data Klien → Penjamin → Assign Layanan + Penunjukan PK'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderRegWizard(v, arg); return; }
  if (view === 'tugas-saya') { setPage('Tugas Saya', 'Tugas Anda'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderTugasSaya(v); return; }
  if (view === 'tugas-pk') { setPage('Tugas PK', 'Penugasan & pengalihan tugas'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderTugasPK(v); return; }
  if (view === 'profil') { await profil(arg); return; }
  if (view === 'litmas') { setPage('Litmas', 'Daftar Litmas'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderLitmas(v); return; }
  if (view === 'pendampingan') { setPage('Pendampingan Anak', 'Pendampingan anak di Kepolisian, Kejaksaan, dan Pengadilan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPendampingan(v); return; }
  if (view === 'anev') { setPage('Anev — Pemeriksaan Litmas', 'Pemeriksaan Litmas oleh pemeriksa sebelum Sidang TPP'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderAnev(v); return; }
  if (view === 'sidang') {
    if (arg !== undefined && arg !== null && arg !== '' && arg !== 'antrean' && arg !== 'jadwal') { setPage('Sidang TPP', 'Peserta, keputusan & berita acara'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderSidangDetail(v, arg); return; }
    const tabSidang = arg === 'jadwal' ? 'jadwal' : 'antrean'; // klik menu = tab Antrean (tab pertama)
    setPage('Sidang TPP', tabSidang === 'jadwal' ? 'Jadwal & Hasil — jadwal, peserta & keputusan' : 'Antrean — Layak anev, belum terdaftar ke jadwal');
    v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderSidang(v, tabSidang); return;
  }
  if (view === 'alur') { if (arg) { setPage('Alur Kasus', 'Linimasa otomatis usulan → registrasi → surat tugas → anev → sidang TPP → pengiriman Srikandi → selesai'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderAlurDetail(v, arg); return; } setPage('Monitoring', 'Alur layanan, beban kasus PK & butuh perhatian'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderMonitoring(v); return; }
  if (view === 'monitoring') { setPage('Monitoring', 'Alur layanan, beban kasus PK & butuh perhatian'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderMonitoring(v); return; }
  if (view === 'peta') { setPage('Peta Sebaran Klien', 'Klien aktif per kecamatan & kelurahan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPeta(v); return; }
  if (view === 'bimker') { setPage('Bimbingan Kerja', 'Asesmen, program & mitra'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderBimker(v); return; }
  if (view === 'pembimbingan') { setPage('Pembimbingan', 'Jadwal Pembimbingan, catatan & evaluasi'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPembimbingan(v); return; }
  if (view === 'izin') { if (arg) { setPage('Detail Izin', 'Dokumen & pengawasan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderIzinDetail(v, arg); return; } setPage('Izin Luar Kota/Negeri', 'Permohonan & pengawasan izin'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderIzin(v); return; }
  if (view === 'pengawasan') { setPage('Pengawasan', 'Pengawasan berkala & insidentil'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPengawasan(v); return; }
  if (view === 'tahap') { setPage('Fase Pembimbingan & Penilaian Ulang', 'Fase pembimbingan, klasifikasi & matriks pengakhiran'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderTahap(v); return; }
  if (view === 'kelompok') { if (arg) { setPage('Detail Kelompok Layanan Bimbingan Integrasi', 'Anggota & rapat berkala'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderKelompokDetail(v, arg); return; } setPage('Kelompok Layanan Bimbingan Integrasi', 'Pengawasan berbasis masyarakat'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderKelompok(v); return; }
  if (view === 'pelanggaran') { setPage('Pelanggaran & Pencabutan', 'Pelanggaran, pelanggar berulang & usulan pencabutan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderPelanggaran(v); return; }
  if (view === 'laporan') { setPage('Laporan & Statistik', 'Rekap bulanan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderLaporan(v); return; }
  if (view === 'agenda') { setPage('Agenda & Pengingat', 'Litmas, jadwal, sidang & akhir bimbingan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderAgenda(v); return; }
  if (view === 'referensi') { setPage('Referensi', ''); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderReferensi(v); return; }
  if (view === 'users') { setPage('Manajemen User', 'Akun, peran, seksi lengkap & jabatan struktural'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderUsers(v); return; }
  if (view === 'hak-akses') { setPage('Hak Akses', 'Matriks Hak Akses menu × peran — beda dari Fungsi Tugas per user'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderHakAkses(v); return; }
  if (view === 'fungsi') { setPage('Fungsi Tugas', 'Fungsi tugas tambahan per user — beda dari Hak Akses menu per peran'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderFungsi(v); return; }
  if (view === 'admin-fonnte') { setPage('Admin Fonnte & Draft Sprint', 'Pengingat WhatsApp & draft sprint'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderAdminFonnte(v); return; }
  if (view === 'arsip') { setPage('Arsip Data', 'Data salah input yang diarsipkan'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderArsip(v); return; }
  if (view === 'audit-log') { setPage('Audit Log', 'Tracing perubahan semua user'); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderAuditLog(v); return; }
}


/* ---------- v2.13: tabel Beranda berpaginasi (10 baris/halaman) ----------
   Dua section Beranda ("Litmas mendekati tenggat" + "Jadwal hari
   ini") tadinya daftar panjang sampai bawah. Kini tabel 10 baris
   per halaman, paginasi masing-masing INDEPENDEN (state terpisah,
   ganti halaman hanya menggambar ulang section itu — tanpa muat
   ulang data, tanpa menyentuh section lain). Data + urutan +
   saring peran persis dari /api/dashboard existing (server hanya
   melepas LIMIT 10 lama di litmasTenggat supaya pager bisa jalan
   dan badge = total sebenarnya); tiap renderDashboard (data segar) halaman direset ke 1.
   Keadaan kosong tetap emptyState existing, tanpa tabel/pager. */
const DASH_PER_HALAMAN = 10;
const DASH_PAGER = {
  tenggat: { rows: [], page: 1 },
  jadwal: { rows: [], page: 1 },
};
function dashPagerPotong(st) {
  const total = st.rows.length;
  const totalPages = Math.max(1, Math.ceil(total / DASH_PER_HALAMAN));
  st.page = Math.min(Math.max(1, st.page || 1), totalPages); // jepit: data menyusut tidak menyisakan halaman kosong
  const awal = (st.page - 1) * DASH_PER_HALAMAN;
  return { total, totalPages, page: st.page, rows: st.rows.slice(awal, awal + DASH_PER_HALAMAN), dari: total ? awal + 1 : 0, sampai: Math.min(total, awal + DASH_PER_HALAMAN) };
}
function dashPagerHTML(jenis, p) {
  if (p.total <= DASH_PER_HALAMAN) return ''; // satu halaman: tanpa pager, tetap rapi
  return `<div class="pager dash-pager"><span class="muted small">Menampilkan ${p.dari}–${p.sampai} dari ${p.total}</span><div class="btn-row">
    <button type="button" class="ghost sm" ${p.page <= 1 ? 'disabled' : ''} onclick="dashGantiHalaman('${jenis}', ${p.page - 1})">← Sebelumnya</button>
    <span class="small">Hal ${p.page} / ${p.totalPages}</span>
    <button type="button" class="ghost sm" ${p.page >= p.totalPages ? 'disabled' : ''} onclick="dashGantiHalaman('${jenis}', ${p.page + 1})">Berikutnya →</button></div></div>`;
}
function dashTenggatHTML() {
  const p = dashPagerPotong(DASH_PAGER.tenggat);
  if (!p.total) return emptyState('✅', 'Tidak ada Litmas mendesak', 'Semua Litmas masih jauh dari tenggat.');
  return `<div class="table-wrap dash-tabel-wrap"><table class="dash-tabel"><thead><tr><th>Klien</th><th>Jenis Litmas</th><th>Tenggat</th><th>Sisa</th></tr></thead><tbody>`
    + p.rows.map(x => `<tr><td><b>${esc(x.klien_nama)}</b>${x.no_permintaan ? `<div class="meta muted small">${esc(x.no_permintaan)}</div>` : ''}${x.kategori ? `<span class="badge ${x.kategori === 'Anak' ? 'violet' : 'info'}">${esc(x.kategori)}</span>` : ''}</td><td>${esc(x.jenis_litmas || '')}<div class="meta muted small">${esc(x.status)} • ${esc(x.pemohon || '-')}</div></td><td>${fmtTgl(x.deadline)}</td><td>${x.sisa_hari_kerja !== undefined && x.sisa_hari_kerja !== null ? sisaHariKerjaBadge(x.sisa_hari_kerja) : urgencyBadge(x.deadline)}</td></tr>`).join('')
    + `</tbody></table></div>` + dashPagerHTML('tenggat', p);
}
function dashJadwalHTML() {
  const p = dashPagerPotong(DASH_PAGER.jadwal);
  if (!p.total) return emptyState('🗓', 'Tidak ada jadwal hari ini', 'Tidak ada Wajib Lapor, Kunjungan Rumah, atau Konseling yang terjadwal hari ini.');
  return `<div class="table-wrap dash-tabel-wrap"><table class="dash-tabel"><thead><tr><th>Jadwal</th><th>Klien</th><th>Status</th></tr></thead><tbody>`
    + p.rows.map(x => `<tr><td><b>${esc(jenisJadwalLabel(x.jenis))}</b><div class="meta muted small">${esc(x.keterangan || 'Tanpa keterangan')}</div></td><td>${esc(x.klien_nama)}</td><td><div class="dash-aksi">${x.turunan ? `<span class="badge gold" title="Jadwal turunan wajib lapor bulanan.">Turunan</span><button type="button" class="primary sm" onclick="catatHasilWajlap(${x.klien_id}, '${x.tanggal}', 'Hadir', 'dashboard')">✓ Hadir</button><button type="button" class="ghost sm" onclick="catatHasilWajlap(${x.klien_id}, '${x.tanggal}', 'Tidak Hadir', 'dashboard')">Tidak Hadir</button>` : ''}<span class="badge slate">${esc(x.status || 'Terjadwal')}</span></div></td></tr>`).join('')
    + `</tbody></table></div>` + dashPagerHTML('jadwal', p);
}
function dashGantiHalaman(jenis, page) {
  const st = DASH_PAGER[jenis];
  if (!st) return;
  st.page = page;
  const el = document.getElementById(jenis === 'tenggat' ? 'dashTenggatIsi' : 'dashJadwalIsi');
  if (el) el.innerHTML = jenis === 'tenggat' ? dashTenggatHTML() : dashJadwalHTML();
}

/* ---------- Dashboard ---------- */
async function renderDashboard(v) {
  const bulanIni = new Date().toISOString().slice(0, 7);
  // v2.20 — dashboard sadar peran (definisi existing v1.20):
  // isPK = peran persis 'PK'. Pejabat (Kepala/Kasi/Kasubsi) dan
  // Admin TU adalah nilai peran tersendiri, jadi tidak ikut
  // terpengaruh; PK ber-fungsi tambahan (mis. Operator) tetap
  // dashboard PK seperti cakupan/perhatian existing.
  const isPK = !!(ME && ME.peran === 'PK');
  // v1.89 — empat sumber Beranda dimuat PARALEL (sebelumnya
  // berurutan dashboard -> laporan -> monitoring -> agenda, jadi
  // latensi + antrean server menumpuk). Kegagalan tiap sumber
  // ditangani persis seperti sebelumnya: dashboard gagal = pesan
  // gagal, laporan/monitoring gagal = bagian itu kosong/'—',
  // agenda gagal = daftar kosong. Angka tetap satu sumber yang
  // sama (pipeline dari /api/monitoring, v1.61).
  const [hasilDash, lap, monBerandaAwal, agendaAwal] = await Promise.all([
    api('/api/dashboard').then(d => ({ d })).catch(e => ({ e })),
    api('/api/laporan?bulan=' + bulanIni).catch(() => null),
    // v2.20 — /api/monitoring di Beranda hanya untuk kartu Alur
    // Proses Bisnis; PK tidak menampilkannya, jadi tidak dimuat
    // sama sekali untuk PK (API/hitungan Monitoring tidak diubah,
    // menu Monitoring tetap persis untuk semua peran).
    isPK ? Promise.resolve(null) : api('/api/monitoring').catch(() => null),
    api('/api/agenda').catch(() => []),
  ]);
  if (hasilDash.e) { v.innerHTML = `<div class="alert">Gagal memuat dashboard: ${esc(hasilDash.e.message)}</div>`; return; }
  const d = hasilDash.d;
  // v2.13 — data segar: isi + reset halaman kedua tabel Beranda.
  DASH_PAGER.tenggat = { rows: Array.isArray(d.litmasTenggat) ? d.litmasTenggat : [], page: 1 };
  DASH_PAGER.jadwal = { rows: Array.isArray(d.jadwalHariIni) ? d.jadwalHariIni : [], page: 1 };
  // v1.93 — grafik Beranda hanya klien berjalan; arsip Berakhir
  // keluar dari hitungan aktif dashboard (Laporan tetap historis).
  const programParts = (lap && lap.perProgram ? lap.perProgram : []).map(p => ({ label: programLabel(p.program), value: (p.jumlah || 0) - (p.berakhir || 0) })).filter(p => p.value > 0).sort((a, b) => b.value - a.value);
  const klienBerjalanDash = d.klienBerjalan != null ? d.klienBerjalan : (d.totalKlien - (d.klienBerakhir || 0));
  const klienArsipDash = d.klienArsipBerakhir != null ? d.klienArsipBerakhir : (d.klienBerakhir || 0);
  // Donut keaktifan butuh data per klien. Bila total klien > 500, jangan memuat
  // seluruh daftar klien ke memori — ganti donut keaktifan dengan ringkasan program
  // (dari /api/laporan) dan tampilkan catatan.
  const bigData = klienBerjalanDash > 500;
  let klien = [], keaktifanParts = [];
  if (!bigData) {
    try { klien = await api('/api/klien'); KLIEN = klien; } catch (e) { klien = []; }
    // v1.24 — donut memakai keaktifan turunan (§2.1), bukan status tersimpan.
    const byKeaktifan = {};
    klien.forEach(k => { if (k.keaktifan === 'berakhir') return; const key = k.keaktifan === 'aktif' ? 'Aktif Bimbingan' : k.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan' : 'Litmas Saja'; byKeaktifan[key] = (byKeaktifan[key] || 0) + 1; });
    keaktifanParts = Object.entries(byKeaktifan).map(([label, value]) => ({ label, value }));
  }
  // v1.61 — pipeline Beranda SATU SUMBER dengan Monitoring: perTahap
  // dari /api/monitoring yang sama (scope peran sama, 9 tahap persis),
  // bukan hitungan tahap terpisah dari daftar klien. Tetap dimuat dan
  // ditampilkan saat data besar (bigData hanya mengatur donut di
  // bawah). Bila monitoring gagal dimuat, 9 label tetap tampil dengan
  // angka '—' (tidak mengarang hitungan dari sumber lain).
  const monBeranda = monBerandaAwal; // v1.89 — sudah dimuat paralel di atas
  const pipelineBeranda = (monBeranda && Array.isArray(monBeranda.perTahap) && monBeranda.perTahap.length)
    ? monBeranda.perTahap
    : ALUR_TAHAP_LIST.map(t => ({ tahap: t, label: ALUR_TAHAP_LABEL_FE[t], jumlah: null }));
  const agendaItems = Array.isArray(agendaAwal) ? agendaAwal : []; // v1.89 — paralel di atas
  // v1.20 — dashboard sadar peran (presentasi saja; hak akses & angka
  // tetap difilter server lewat klienScope di /api/dashboard & /api/laporan).
  const isPimpinan = ME && (ME.peran === 'KEPALA' || ME.peran === 'ADMIN_TU');
  const cakupanTeks = isPK ? 'Di bawah ini hanya beban kasus &amp; tugas <b>Anda</b> — bukan data global Bapas.'
    : isPimpinan ? 'Gambaran <b>global</b> ' + esc(INST.nama_singkat) + '.'
    : 'Data <b>seksi Anda</b> (Dewasa/Anak).';
  const labelKlien = isPK ? 'Klien berjalan beban kasus Anda' : isPimpinan ? 'Klien berjalan' : 'Klien berjalan seksi Anda';
  // v1.25 — kartu Beranda bisa diklik (drill-down): tiap kartu membuka
  // tabel + filter yang sama dengan angka kartu. Keaktifan tiga keadaan:
  // Aktif = terdaftar pembimbingan (SK/penetapan) dan pembimbingan
  // berjalan; Berakhir = pernah pembimbingan lalu berakhir, ATAU bebas
  // murni (belum pernah pembimbingan, Litmas selesai, masa pidana lewat
  // — sub-hitungan di dalam Berakhir); Belum Aktif Bimbingan = belum pernah
  // pembimbingan (Litmas integrasi saja). REVISI v1.28.
  v.innerHTML = `
  <div class="card dash-hero anim-in-1">
    <div class="card-head"><div><h2>Selamat ${new Date().getHours() < 11 ? 'pagi' : new Date().getHours() < 15 ? 'siang' : new Date().getHours() < 19 ? 'sore' : 'malam'}, ${esc(ME.nama.split(' ')[0])} 👋</h2>
    <p class="muted" style="margin:0">Anda masuk sebagai <b>${esc(ME.peran_label)}</b> • Seksi ${esc(ME.seksi)}. ${cakupanTeks}</p></div>
    ${bisaBagianRegistrasi() ? `<button class="gold" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button>` : ''}</div>
    <div class="grid" style="margin-top:14px">
      <div class="stat clickable" role="button" tabindex="0" onclick="bukaKlienKeaktifan('')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaKlienKeaktifan('')}"><b data-count="${klienBerjalanDash}">0</b><span class="stat-label">${labelKlien}</span><div class="stat-sub">${(d.klienAktif != null && d.klienBelumAktif != null) ? `Aktif Bimbingan: ${d.klienAktif} • Belum Aktif Bimbingan: ${d.klienBelumAktif}${d.klienLitmasSaja != null ? ` • Litmas Saja: ${d.klienLitmasSaja}` : ''}` : 'Rincian di menu Klien'}</div><div class="stat-sub"><button class="linklike" onclick="event.stopPropagation();bukaKlienArsip()">Arsip Berakhir: ${klienArsipDash}${d.klienBebasMurni != null ? ` (termasuk Bebas Murni: ${d.klienBebasMurni})` : ''}</button> • Total termasuk arsip: ${d.totalKlien}</div>${(d.klienAktifTerverifikasi != null) ? `<div class="stat-sub">Aktif Bimbingan terverifikasi: ${d.klienAktifTerverifikasi}</div>` : ''}${(d.residivisData != null && d.residivisGanda != null) ? `<div class="stat-sub">Residivis (data): ${d.residivisData} • Berakhir lalu dibimbing lagi: ${d.residivisGanda}</div>` : ''}</div>
      <div class="stat clickable" role="button" tabindex="0" title="${modeSimulasi() ? 'Mode Simulasi: Litmas semua tahun dihitung menurut status nyata.' : 'Episode tugas aktif semua tahun dihitung berjalan; historis pasif dianggap selesai.'}" onclick="bukaLitmasBerjalan()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaLitmasBerjalan()}"><b data-count="${d.litmasJalan}">0</b><span class="stat-label">Litmas berjalan</span><div class="stat-sub">Belum terkirim ke Srikandi</div></div>
      <div class="stat clickable" role="button" tabindex="0" onclick="bukaAgendaHariIni()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaAgendaHariIni()}"><b data-count="${d.jadwalHariIni.length}">0</b><span class="stat-label">Jadwal hari ini</span><div class="stat-sub">Wajib Lapor • Kunjungan Rumah • Konseling</div></div>
      <div class="stat clickable" role="button" tabindex="0" onclick="bukaKlienAkhir30()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaKlienAkhir30()}"><b data-count="${d.akhirBimbinganJumlah != null ? d.akhirBimbinganJumlah : d.akhirBimbingan.length}">0</b><span class="stat-label">Klien hampir selesai</span><div class="stat-sub">Berakhir dalam 30 hari</div></div>
    </div>
  </div>

  ${d.litmasRincian ? `<div class="card anim-in-2"><div class="card-head"><div><h3>Rincian Litmas Klien Berjalan</h3><p class="muted" style="margin:0">Tanpa arsip Berakhir — klik untuk melihat daftarnya. Rekap historis lengkap di Laporan.</p></div></div>
    <div class="grid-2">
      <div class="clickable" role="button" tabindex="0" onclick="bukaLitmasTerdaftar('1')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaLitmasTerdaftar('1')}" style="background:var(--canvas-soft);border-radius:12px;padding:12px 14px"><span class="badge info">Klien terdaftar pembimbingan</span> <b style="font-size:20px">${d.litmasRincian.terdaftar.baris}</b> <span class="muted small">baris / ${d.litmasRincian.terdaftar.klien} klien</span><div class="small" style="margin-top:6px">Masuk: <b>${d.litmasRincian.terdaftar.masuk}</b> • Selesai: <b>${d.litmasRincian.terdaftar.selesai}</b></div></div>
      <div class="clickable" role="button" tabindex="0" onclick="bukaLitmasTerdaftar('0')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaLitmasTerdaftar('0')}" style="background:var(--canvas-soft);border-radius:12px;padding:12px 14px"><span class="badge violet">Litmas-only</span> <b style="font-size:20px">${d.litmasRincian.litmas_only.baris}</b> <span class="muted small">baris / ${d.litmasRincian.litmas_only.klien} klien</span><div class="small" style="margin-top:6px">Masuk: <b>${d.litmasRincian.litmas_only.masuk}</b> • Selesai: <b>${d.litmasRincian.litmas_only.selesai}</b></div></div>
    </div></div>` : ''}

  ${(d.wajlapTanpaTglMulai && d.wajlapTanpaTglMulai.jumlah > 0) ? `<div class="card anim-in-2"><div class="card-head"><div><h3>Lengkapi tanggal mulai pembimbingan</h3><p class="muted" style="margin:0"><b>${d.wajlapTanpaTglMulai.jumlah} klien Aktif Bimbingan</b> belum punya tanggal mulai — periode pembimbingannya belum lengkap (jadwal Wajib Lapor mengikuti wajib lapor terakhir / tanggal register bila ada).</p></div><button class="primary sm" onclick="bukaKlienTanpaTglMulai()">Lihat klien →</button></div></div>` : ''}

  ${d.perKategori ? `<div class="card anim-in-2"><div class="card-head"><div><h3>Dewasa vs Anak — Klien Berjalan</h3><p class="muted" style="margin:0">Angka besar tanpa arsip Berakhir; arsip ditampilkan kecil terpisah.</p></div></div>
    <div class="grid-2">
      <div style="background:var(--canvas-soft);border-radius:12px;padding:12px 14px"><span class="badge info">Dewasa</span> <b style="font-size:20px">${d.perKategori.Dewasa.berjalan != null ? d.perKategori.Dewasa.berjalan : d.perKategori.Dewasa.total - d.perKategori.Dewasa.berakhir}</b> <span class="muted small">klien berjalan</span><div class="small" style="margin-top:6px">Aktif Bimbingan: <b>${d.perKategori.Dewasa.aktif}</b> • Belum Aktif Bimbingan: <b>${d.perKategori.Dewasa.belum_aktif || 0}</b> • Litmas Saja: <b>${d.perKategori.Dewasa.litmas_saja || 0}</b></div><div class="small muted">Arsip Berakhir: ${d.perKategori.Dewasa.berakhir} • Total termasuk arsip: ${d.perKategori.Dewasa.total}</div></div>
      <div style="background:var(--canvas-soft);border-radius:12px;padding:12px 14px"><span class="badge violet">Anak</span> <b style="font-size:20px">${d.perKategori.Anak.berjalan != null ? d.perKategori.Anak.berjalan : d.perKategori.Anak.total - d.perKategori.Anak.berakhir}</b> <span class="muted small">klien berjalan</span><div class="small" style="margin-top:6px">Aktif Bimbingan: <b>${d.perKategori.Anak.aktif}</b> • Belum Aktif Bimbingan: <b>${d.perKategori.Anak.belum_aktif || 0}</b> • Litmas Saja: <b>${d.perKategori.Anak.litmas_saja || 0}</b></div><div class="small muted">Arsip Berakhir: ${d.perKategori.Anak.berakhir} • Total termasuk arsip: ${d.perKategori.Anak.total}</div></div>
    </div></div>` : ''}

  ${dashboardPetaHTML()}

  ${dashboardRegTugasHTML(d)}

  ${isPK ? dashboardPerhatianSayaHTML(d) : dashboardV16HTML(d, { beban: isPimpinan })}
  ${dashboardV111HTML(d)}
  ${dashboardPerbaikanHTML(d)}
  ${dashboardFungsiHTML()}

  ${isPK ? '' : `<div class="card anim-in-2">
    <div class="card-head"><h3>Alur Proses Bisnis — Pipeline Monitoring</h3><span class="chip">Usulan Masuk → Alur Selesai</span></div>
    <p class="muted small">Sembilan tahap yang sama dengan Monitoring — tahap ditentukan otomatis, tidak diubah manual.</p>
    <div class="pipeline">${pipelineBeranda.map(p => `<div class="pipe-step ${p.jumlah ? 'active' : ''}"><div class="pipe-dot">${p.jumlah == null ? '—' : p.jumlah}</div><div class="pipe-label">${esc(p.label)}</div></div>`).join('')}</div>
    <div class="grid" style="margin-top:14px">${pipelineBeranda.map(p => `<div style="background:var(--canvas-soft);border-radius:12px;padding:10px 12px"><b>${p.jumlah == null ? '—' : p.jumlah}</b> <span class="small muted">${esc(p.label)}</span></div>`).join('')}</div>
  </div>`}

  <div class="grid-2">
    <div class="card anim-in-3"><h3>${bigData ? 'Klien Berjalan per Program' : 'Keaktifan Klien Berjalan'}</h3>
      ${bigData
        ? (programParts.length ? donutSVG(programParts, programParts.reduce((a, p) => a + p.value, 0), 'klien berjalan') + '<p class="hint" style="margin-top:10px">Tanpa arsip Berakhir. Rekap historis lengkap di Laporan.</p>' : emptyState('📊', 'Belum ada klien berjalan', 'Belum ada klien berjalan yang bisa Anda akses.'))
        : (keaktifanParts.length ? donutSVG(keaktifanParts, keaktifanParts.reduce((a, p) => a + p.value, 0), 'klien berjalan') + `<p class="hint" style="margin-top:10px">Arsip Berakhir terpisah: <b>${klienArsipDash}</b> klien — lihat lewat filter Arsip di menu Klien.</p>` : emptyState('📊', 'Belum ada klien berjalan', 'Belum ada klien berjalan yang bisa Anda akses.'))}</div>
    <div class="card anim-in-3"><h3>Klien Berjalan per Program</h3>${programParts.length ? barsHTML(programParts, Math.max(...programParts.map(p => p.value))) : emptyState('📈', 'Belum ada data program', 'Program klien akan muncul setelah ada registrasi.')}
    <p class="hint" style="margin-top:12px">PB/CB/CMB &amp; Asimilasi — UU 22/2022 • Pidana Pengawasan maks 36 bln &amp; Kerja Sosial 8–240 jam — KUHP UU 1/2023.</p></div>
  </div>

  <div class="grid-2">
    <div class="card anim-in-4"><div class="card-head"><h3>⚠ Litmas mendekati tenggat</h3><span class="badge warn">${d.litmasTenggat.length}</span></div>
      <div id="dashTenggatIsi">${dashTenggatHTML()}</div></div>
    <div class="card anim-in-4"><div class="card-head"><h3>🗓 Jadwal hari ini</h3><span class="badge info">${d.jadwalHariIni.length}</span></div>
      <div id="dashJadwalIsi">${dashJadwalHTML()}</div></div>
  </div>

  <div class="card anim-in-5"><div class="card-head"><h3>📅 Agenda minggu ini</h3><button class="ghost sm" onclick="show('agenda')">Lihat Agenda Lengkap →</button></div>
    ${agendaItems.length ? agendaItems.slice(0, 5).map(a => `<div class="list-row clickable" onclick="agendaGo('${esc(a.ref_type)}', ${a.ref_id})"><div class="grow"><b>${esc(a.jenis)}</b> — ${esc(a.judul)}<div class="meta">${fmtTgl(a.tanggal)}${a.klien_nama ? ' • ' + esc(a.klien_nama) : ''}</div></div>${agendaUrgencyBadge(a.urgensi)}</div>`).join('') + (agendaItems.length > 5 ? `<p class="hint">+ ${agendaItems.length - 5} agenda lainnya minggu ini.</p>` : '') : emptyState('📅', 'Tidak ada agenda minggu ini', 'Tidak ada tenggat Litmas, jadwal, sidang TPP, atau akhir bimbingan dalam 7 hari ke depan.')}</div>

  <div class="card anim-in-5"><div class="card-head"><h3>Klien mendekati akhir bimbingan (30 hari)</h3><span class="badge warn">${d.akhirBimbingan.length}</span></div>
    ${d.pengakhiranH7 !== undefined && d.pengakhiranH7 !== null ? `<div class="notice"><b>${d.pengakhiranH7} pengingat pengakhiran H-7 sudah jatuh tempo</b> — surat pemberitahuan H-7 (SE 208) perlu dikirim sebelum jatuh tempo. Bila H-7 jatuh Sabtu, Minggu, libur nasional, atau cuti bersama, pengingat dimajukan ke hari kerja sebelumnya.</div>` : ''}
    ${d.akhirBimbingan.length ? d.akhirBimbingan.map(x => `<div class="list-row"><div class="avatar sm ${avClass(x.nama)}">${initials(x.nama)}</div><div class="grow"><b>${esc(x.nama)}</b> <span class="muted">• ${esc(noRegTampil(x))}</span><div class="meta">${programLabel(x.jenis_program)} • Berakhir ${fmtTgl(x.tgl_akhir)} • Pengingat H-7 ${fmtTgl(x.tgl_pengingat_h7 || tanggalPengingatH7(x.tgl_akhir))}</div></div><button class="ghost sm" onclick="show('profil',${x.id})">Profil Klien 360 →</button></div>`).join('') : emptyState('🎉', 'Tidak ada klien yang hampir selesai', 'Tidak ada klien yang masa bimbingannya berakhir dalam 30 hari.')}</div>`;
  animateCounters(v);
}

/* ---------- v1.20.2: Peta Sebaran Klien — poligon GeoJSON (Leaflet lokal) ---------- */
// Leaflet 1.9.4 UMD dimuat malas (lazy) dari public/vendor/ — 0 CDN.
// Ubin peta dari OpenStreetMap (butuh internet); bila ubin gagal dimuat,
// poligon (vektor, tidak bergantung ubin) + tabel di bawah tetap tampil.
// Batas wilayah = poligon resmi BIG/Kemendagri (via Laravel Nusa, MIT),
// dibundel lokal di public/geojson/jakarta-barat-{kecamatan,kelurahan}.geojson
// (bukan public/data/ — pola data/ di .gitignore akan mengabaikannya):
// 8 kecamatan + 56 kelurahan, nama + id dicocokkan ke db/seed.sql.
// Peta hanya menampilkan AGREGAT jumlah klien per wilayah; nama/alamat
// perorangan tidak pernah di-plot.
// v1.46 — titik tengah kecamatan + pusat peta dari config instansi
// (dicocokkan menurut NAMA kecamatan, bukan id, supaya database lama
// yang id wilayahnya berbeda tetap benar).
const PETA_KEC = (INST.kecamatan || []).filter(k => k.lat != null && k.lng != null);
const PETA_PUSAT = INST.peta_pusat || (PETA_KEC.length ? [PETA_KEC[0].lat, PETA_KEC[0].lng] : null);
let PETA = { data: null, tingkat: 'kecamatan', kecId: null, map: null, layer: null, tileGagal: 0, wilayah: null, geo: null, geoGagal: false };
function petaCentroidKec(id, nama) { const k = PETA_KEC.find(x => nama && x.nama === nama); return k ? [k.lat, k.lng] : PETA_PUSAT; }
// Fallback bila GeoJSON gagal dimuat: centroid kecamatan + sebaran spiral
// deterministik (±0,012°) supaya marker tidak menumpuk di satu titik.
function petaCentroidKel(kecId, idx, kecNama) {
  const pusat = petaCentroidKec(kecId, kecNama);
  if (!pusat) return null;
  const [la, ln] = pusat;
  const a = idx * 2.399963, r = 0.006 + 0.0035 * (idx % 3);
  return [la + Math.sin(a) * r, ln + Math.cos(a) * r];
}
// Muat GeoJSON batas wilayah dari file lokal (sekali per buka halaman peta).
async function muatGeoJSON() {
  if (PETA.geo) return PETA.geo;
  // v1.46 — berkas batas wilayah per instansi dari config; tanpa
  // berkas (null/kosong) peta tampil nonaktif rapi, bukan error.
  if (!INST.geojson_kecamatan || !INST.geojson_kelurahan) { PETA.geoNonaktif = true; return null; }
  try {
    const [kecamatan, kelurahan] = await Promise.all([
      fetch(INST.geojson_kecamatan).then(r => { if (!r.ok) throw new Error('kecamatan HTTP ' + r.status); return r.json(); }),
      fetch(INST.geojson_kelurahan).then(r => { if (!r.ok) throw new Error('kelurahan HTTP ' + r.status); return r.json(); }),
    ]);
    if (!kecamatan.features || !kelurahan.features) throw new Error('GeoJSON tanpa features');
    PETA.geo = { kecamatan, kelurahan };
    return PETA.geo;
  } catch (e) { PETA.geoGagal = true; return null; }
}
// Skala warna choropleth (navy/emas): makin gelap = makin banyak klien.
// Akar kuadrat supaya wilayah kecil tetap terbaca bedanya.
const PETA_WARNA = ['#F2E8C9', '#E3CD85', '#C9A227', '#8A6D1B', '#0B1F3A'];
function petaWarna(total, maks) {
  const t = Math.sqrt(Math.max(total, 0) / Math.max(maks, 1));
  return PETA_WARNA[Math.min(PETA_WARNA.length - 1, Math.floor(t * PETA_WARNA.length))];
}
function petaStyleWilayah(wil, maks) {
  return { color: '#FFFFFF', weight: 1.5, opacity: 1, fillColor: petaWarna(wil.aktif, maks), fillOpacity: 0.78 };
}
// Label angka di tengah wilayah (tidak interaktif — klik tembus ke poligon).
function petaLabel(latlng, teks) {
  // iconSize 0x0 + anchor 0,0: titik latlng = sudut kiri-atas div luar;
  // .peta-label (CSS) menggeser dirinya sendiri -50%/-50% ke tengah titik.
  const icon = L.divIcon({ className: 'peta-label-wrap', html: `<div class="peta-label">${teks}</div>`, iconSize: [0, 0], iconAnchor: [0, 0] });
  return L.marker(latlng, { icon, interactive: false, keyboard: false });
}
function petaFitBounds(b) {
  if (!PETA.map || !b || !b.isValid || !b.isValid()) return;
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { PETA.map.fitBounds(b, { padding: [24, 24], animate: !rm }); } catch (e) {}
}
function hancurkanPeta() {
  try { if (PETA.map) { PETA.map.stop(); PETA.map.remove(); } } catch (e) {} // v1.20.3 — stop() dulu: mematikan animasi zoom/flyTo yang sedang jalan supaya tidak melempar _leaflet_pos saat wadah peta diganti.
  PETA.map = null; PETA.layer = null;
}
async function muatLeaflet() {
  if (window.L) return true;
  const cssOk = new Promise(res => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet.css'; l.onload = () => res(true); l.onerror = () => res(false); document.head.appendChild(l); });
  const jsOk = new Promise(res => { const s = document.createElement('script'); s.src = 'vendor/leaflet.js'; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
  await Promise.all([cssOk, jsOk]);
  return typeof window.L !== 'undefined';
}
function petaFlyTo(latlng, zoom) {
  if (!PETA.map) return;
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) PETA.map.setView(latlng, zoom, { animate: false });
  else PETA.map.flyTo(latlng, zoom, { duration: 1.2 });
}
function petaBuatMarker(wil, latlng, maxTotal, tingkat) {
  const r = 11 + 17 * Math.sqrt(Math.max(wil.aktif, 0) / Math.max(maxTotal, 1));
  const icon = L.divIcon({ className: 'peta-marker-wrap', html: `<div class="peta-marker" style="width:${Math.round(r * 2)}px;height:${Math.round(r * 2)}px"><span>${wil.aktif}</span></div>`, iconSize: [Math.round(r * 2), Math.round(r * 2)], iconAnchor: [Math.round(r), Math.round(r)] });
  const m = L.marker(latlng, { icon, title: wil.nama + ' — ' + wil.aktif + ' klien Aktif Bimbingan' });
  m.on('click', () => petaPilihWilayah(wil, tingkat));
  m.bindTooltip(`${esc(wil.nama)} — ${wil.aktif} klien Aktif Bimbingan`, { direction: 'top' });
  return m;
}
function petaGambarLayer() {
  if (!PETA.map || !PETA.data) return;
  if (PETA.layer) { try { PETA.map.removeLayer(PETA.layer); } catch (e) {} }
  const layer = L.layerGroup();
  const geo = PETA.geo;
  if (geo && geo.kelurahan && geo.kelurahan.features) {
    if (PETA.tingkat === 'kecamatan') {
      // Tingkat kecamatan: gambar ke-56 poligon kelurahan, diwarnai per
      // kecamatan induknya — jadi batas kecamatan = gabungan batas
      // kelurahannya (akurat, konsisten antar tingkat). Klik poligon
      // mana pun memilih kecamatan induknya.
      const maks = Math.max(1, ...PETA.data.kecamatan.map(k => k.aktif));
      const byKec = new Map(PETA.data.kecamatan.map(k => [k.id, k]));
      const gj = L.geoJSON(geo.kelurahan, {
        style: f => petaStyleWilayah(byKec.get(f.properties.kecamatan_id) || { aktif: 0 }, maks),
        onEachFeature: (f, l) => {
          const kc = byKec.get(f.properties.kecamatan_id);
          if (!kc) return;
          l.bindTooltip(`${esc(kc.nama)} — ${kc.aktif} klien Aktif Bimbingan`, { direction: 'top', sticky: true });
          l.on('click', () => petaPilihWilayah(kc, 'kecamatan'));
          l.on('mouseover', () => l.setStyle({ weight: 3, color: '#C9A227', fillOpacity: 0.9 }));
          l.on('mouseout', () => gj.resetStyle(l));
        },
      });
      layer.addLayer(gj);
      PETA.data.kecamatan.forEach(kc => {
        const feats = geo.kelurahan.features.filter(f => f.properties.kecamatan_id === kc.id);
        if (!feats.length) return;
        const b = L.geoJSON({ type: 'FeatureCollection', features: feats }).getBounds();
        if (b.isValid()) layer.addLayer(petaLabel(b.getCenter(), kc.aktif));
      });
    } else {
      const kec = PETA.data.kecamatan.find(k => k.id === PETA.kecId);
      if (kec) {
        const maks = Math.max(1, ...kec.kelurahan.map(k => k.aktif));
        const byKel = new Map(kec.kelurahan.map(k => [k.id, k]));
        const gj = L.geoJSON(geo.kelurahan, {
          filter: f => f.properties.kecamatan_id === PETA.kecId,
          style: f => petaStyleWilayah(byKel.get(f.properties.id) || { aktif: 0 }, maks),
          onEachFeature: (f, l) => {
            const kl = byKel.get(f.properties.id);
            if (!kl) return;
            l.bindTooltip(`${esc(kl.nama)} — ${kl.aktif} klien Aktif Bimbingan`, { direction: 'top', sticky: true });
            l.on('click', () => petaPilihWilayah(kl, 'kelurahan'));
            l.on('mouseover', () => l.setStyle({ weight: 3, color: '#C9A227', fillOpacity: 0.9 }));
            l.on('mouseout', () => gj.resetStyle(l));
          },
        });
        layer.addLayer(gj);
        kec.kelurahan.forEach(kl => {
          const feat = geo.kelurahan.features.find(f => f.properties.id === kl.id);
          if (!feat) return;
          const b = L.geoJSON(feat).getBounds();
          if (b.isValid()) layer.addLayer(petaLabel(b.getCenter(), kl.aktif));
        });
      }
    }
  } else {
    // Fallback: GeoJSON gagal dimuat — marker centroid lama (v1.20).
    if (PETA.tingkat === 'kecamatan') {
      const maks = Math.max(1, ...PETA.data.kecamatan.map(k => k.aktif));
      PETA.data.kecamatan.forEach(kc => { const c = petaCentroidKec(kc.id, kc.nama); if (c) layer.addLayer(petaBuatMarker(kc, c, maks, 'kecamatan')); });
    } else {
      const kec = PETA.data.kecamatan.find(k => k.id === PETA.kecId);
      if (kec) {
        const maks = Math.max(1, ...kec.kelurahan.map(k => k.aktif));
        kec.kelurahan.forEach((kl, i) => { const c = petaCentroidKel(kec.id, i, kec.nama); if (c) layer.addLayer(petaBuatMarker(kl, c, maks, 'kelurahan')); });
      }
    }
  }
  layer.addTo(PETA.map);
  PETA.layer = layer;
}
function petaProgramParts(wil) {
  return (wil.perProgram || []).map(p => ({ label: programLabel(p.program), value: p.jumlah })).sort((a, b) => b.value - a.value);
}
function petaPanelHTML(wil, judul, sub) {
  const parts = petaProgramParts(wil);
  const maks = parts.length ? Math.max(...parts.map(p => p.value)) : 0;
  return `<div class="card-head"><div><h3>${esc(judul)}</h3><p class="muted" style="margin:0">${sub}</p></div></div>
  <div class="grid" style="margin-top:6px">
    <div class="stat accent-green"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${wil.aktif}">0</b><span>Aktif Bimbingan</span><div class="stat-sub">Pembimbingan berjalan</div></div>
    <div class="stat"><div class="stat-icon">${ico('check', 20)}</div><b data-count="${wil.berakhir != null ? wil.berakhir : wil.selesai}">0</b><span>Berakhir — Arsip</span>${wil.bebas_murni != null ? `<div class="stat-sub">termasuk Bebas Murni: ${wil.bebas_murni}</div>` : ''}</div>
    <div class="stat accent-gold"><div class="stat-icon">${ico('clipboard', 20)}</div><b data-count="${wil.belum_aktif != null ? wil.belum_aktif : 0}">0</b><span>Belum Aktif Bimbingan</span><div class="stat-sub">Litmas reintegrasi, belum pernah pembimbingan</div></div>
    <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${wil.litmas_saja != null ? wil.litmas_saja : 0}">0</b><span>Litmas Saja</span><div class="stat-sub">Litmas non-reintegrasi</div></div>
    <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${wil.total}">0</b><span>Total klien termasuk arsip</span><div class="stat-sub">Aktif Bimbingan + Berakhir — Arsip + Belum Aktif Bimbingan + Litmas Saja</div></div>
  </div>
  <h4 style="margin:16px 0 8px">Per program</h4>
  ${parts.length ? barsHTML(parts, maks) : '<p class="muted small">Belum ada klien di wilayah ini.</p>'}
  <p class="hint" style="margin-top:12px">Angka agregat wilayah dalam cakupan Anda.</p>`;
}
function petaTampilPanel(wil) {
  const el = document.getElementById('petaPanel');
  if (!el || !PETA.data) return;
  if (!wil) {
    // v1.20.4 — panel keseluruhan HARUS memasukkan bucket tanpaWilayah:
    // tanpanya Aktif/Selesai/Litmas hanya menjumlah 8 kecamatan (2.430/
    // 5.059/8.601) padahal total global 9.694 — selisih 258/1.947/2.266.
    const tw = PETA.data.tanpaWilayah;
    const gabung = { total: PETA.data.total, aktif: tw.aktif, selesai: tw.selesai, berakhir: tw.berakhir != null ? tw.berakhir : tw.selesai, belum_aktif: tw.belum_aktif || 0, bebas_murni: tw.bebas_murni || 0, litmas: tw.litmas, perProgram: [] };
    const prog = {};
    (tw.perProgram || []).forEach(p => { prog[p.program] = (prog[p.program] || 0) + p.jumlah; });
    PETA.data.kecamatan.forEach(kc => { gabung.aktif += kc.aktif; gabung.selesai += kc.selesai; gabung.berakhir += (kc.berakhir != null ? kc.berakhir : kc.selesai); gabung.belum_aktif += (kc.belum_aktif || 0); gabung.bebas_murni += (kc.bebas_murni || 0); gabung.litmas += kc.litmas; (kc.perProgram || []).forEach(p => { prog[p.program] = (prog[p.program] || 0) + p.jumlah; }); });
    gabung.perProgram = Object.entries(prog).map(([program, jumlah]) => ({ program, jumlah }));
    el.innerHTML = petaPanelHTML(gabung, INST.kota + ' — keseluruhan', 'Klik poligon kecamatan di peta (atau baris tabel) untuk melihat rincian per kecamatan, lalu drill-down ke kelurahan.');
  } else if (wil._tingkat === 'kecamatan') {
    const kec = PETA.data.kecamatan.find(k => k.id === wil.id);
    el.innerHTML = petaPanelHTML(wil, 'Kecamatan ' + wil.nama, 'Klik poligon kelurahan untuk rincian per kelurahan.')
      + `<h4 style="margin:16px 0 8px">Kelurahan di ${esc(wil.nama)}</h4><div class="table-wrap"><table><thead><tr><th>Kelurahan</th><th>Total</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Belum Aktif Bimbingan</th><th>Litmas</th></tr></thead><tbody>`
      + (kec ? kec.kelurahan.map(kl => `<tr class="clickable" onclick="petaPilihWilayahById(${kl.id}, ${kec.id})"><td><b>${esc(kl.nama)}</b></td><td>${kl.total}</td><td>${kl.aktif}</td><td>${kl.berakhir != null ? kl.berakhir : kl.selesai}</td><td>${kl.belum_aktif != null ? kl.belum_aktif : 0}</td><td>${kl.litmas}</td></tr>`).join('') : '')
      + `</tbody></table></div><p style="margin-top:10px"><button class="ghost sm" onclick="petaReset()">← Kembali ke semua kecamatan</button></p>`;
  } else {
    el.innerHTML = petaPanelHTML(wil, 'Kelurahan ' + wil.nama, 'Bagian dari kecamatan ' + esc(wil._kecNama || '') + '.')
      + `<p style="margin-top:10px"><button class="ghost sm" onclick="petaKembaliKecamatan()">← Kembali ke kecamatan ${esc(wil._kecNama || '')}</button></p>`;
  }
  animateCounters(el);
}
function petaZoomKeKecamatan(kecId) {
  if (!PETA.map) return;
  if (PETA.geo && PETA.geo.kelurahan && PETA.geo.kelurahan.features) {
    const feats = PETA.geo.kelurahan.features.filter(f => f.properties.kecamatan_id === kecId);
    if (feats.length) { petaFitBounds(L.geoJSON({ type: 'FeatureCollection', features: feats }).getBounds()); return; }
  }
  const kecC = PETA.data.kecamatan.find(k => k.id === kecId); const pusatKec = petaCentroidKec(kecId, kecC && kecC.nama); if (pusatKec) petaFlyTo(pusatKec, 13);
}
function petaZoomKeKelurahan(kelId) {
  if (!PETA.map) return;
  if (PETA.geo && PETA.geo.kelurahan && PETA.geo.kelurahan.features) {
    const feat = PETA.geo.kelurahan.features.find(f => f.properties.id === kelId);
    if (feat) { petaFitBounds(L.geoJSON(feat).getBounds()); return; }
  }
  const kec = PETA.data.kecamatan.find(k => k.id === PETA.kecId);
  const idx = kec ? kec.kelurahan.findIndex(k => k.id === kelId) : 0;
  const pusatKel = petaCentroidKel(PETA.kecId, Math.max(idx, 0), kec && kec.nama); if (pusatKel) petaFlyTo(pusatKel, 14);
}
function petaPilihWilayah(wil, tingkat) {
  if (tingkat === 'kecamatan') {
    PETA.tingkat = 'kelurahan'; PETA.kecId = wil.id;
    petaGambarLayer();
    petaTampilPanel({ ...wil, _tingkat: 'kecamatan' });
    petaZoomKeKecamatan(wil.id);
  } else {
    const kec = PETA.data.kecamatan.find(k => k.id === PETA.kecId);
    petaTampilPanel({ ...wil, _tingkat: 'kelurahan', _kecNama: kec ? kec.nama : '' });
    petaZoomKeKelurahan(wil.id);
  }
}
function petaPilihWilayahById(kelId, kecId) {
  const kec = PETA.data.kecamatan.find(k => k.id === kecId);
  if (!kec) return;
  const kl = kec.kelurahan.find(k => k.id === kelId);
  if (!kl) return;
  petaPilihWilayah(kl, 'kelurahan');
}
function petaKembaliKecamatan() {
  const kec = PETA.data.kecamatan.find(k => k.id === PETA.kecId);
  if (!kec) { petaReset(); return; }
  petaZoomKeKecamatan(kec.id);
  petaTampilPanel({ ...kec, _tingkat: 'kecamatan' });
}
function petaTampilSemua() {
  if (!PETA.map) return;
  if (PETA.geo && PETA.geo.kelurahan && PETA.geo.kelurahan.features) {
    try { petaFitBounds(L.geoJSON(PETA.geo.kelurahan).getBounds()); return; } catch (e) {}
  }
  try {
    const b = L.latLngBounds(PETA_KEC.map(k => [k.lat, k.lng]));
    PETA.map.fitBounds(b, { padding: [24, 24] });
  } catch (e) { if (PETA_PUSAT) petaFlyTo(PETA_PUSAT, 12); }
}
function petaReset() {
  PETA.tingkat = 'kecamatan'; PETA.kecId = null;
  petaTampilSemua();
  petaGambarLayer();
  petaTampilPanel(null);
}
async function renderPeta(v) {
  const mySeq = Number(v.dataset.navSeq || 0); // v1.20.3 — token navigasi dari show().
  let d;
  try { d = await api('/api/peta-sebaran'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat data peta: ${esc(e.message)}</div>`; return; }
  PETA = { data: d, tingkat: 'kecamatan', kecId: null, map: null, layer: null, tileGagal: 0, wilayah: null, geo: null, geoGagal: false };
  const cakupan = ME && ME.peran === 'PK' ? 'beban kasus Anda' : ME && (ME.peran === 'KEPALA' || ME.peran === 'ADMIN_TU') ? 'seluruh Bapas' : 'seksi Anda';
  const kelSemua = d.kecamatan.flatMap(kc => kc.kelurahan.map(kl => ({ ...kl, kecNama: kc.nama })));
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Peta Sebaran Klien — ${esc(INST.kota)}</h2>
    <p class="muted" style="margin:0"><b data-count="${d.aktif}">0</b> klien Aktif Bimbingan dalam cakupan Anda (${cakupan}) — dari total ${d.total} klien. Klik poligon kecamatan untuk drill-down ke kelurahan; klik poligon kelurahan untuk rincian.</p></div>
    <button class="ghost sm" onclick="petaReset()">⟲ Semua kecamatan</button></div>
    <p class="hint">Peta memakai poligon batas wilayah, bukan alamat rumah klien.</p>
    ${INST.geojson_kecamatan && INST.geojson_kelurahan
      ? `<div id="petaMap" class="peta-map" role="application" aria-label="Peta sebaran klien ${esc(INST.kota)}">${skeletonSection('peta')}</div>`
      : `<div class="empty-state"><p><b>Peta wilayah belum tersedia untuk ${esc(INST.nama)}.</b></p><p class="muted">Berkas batas wilayah belum tersedia, jadi peta tidak ditampilkan. Angka sebaran per kecamatan dan kelurahan tetap bisa dilihat pada tabel di bawah.</p></div>`}
    <div class="peta-legenda" aria-label="Legenda warna peta"><span>Makin gelap = makin banyak klien Aktif Bimbingan:</span>${['#F2E8C9', '#E3CD85', '#C9A227', '#8A6D1B', '#0B1F3A'].map(w => `<i style="background:${w}"></i>`).join('')}<span>sedikit → banyak</span></div>
    <p class="hint hidden" id="petaTileWarn">⚠ Gambar peta gagal dimuat — mungkin perangkat sedang offline. Poligon &amp; tabel di bawah tetap menampilkan angka.</p>
    <p class="hint hidden" id="petaGeoWarn">⚠ Batas wilayah gagal dimuat — menampilkan marker titik sebagai cadangan. Tabel di bawah tetap menampilkan angka.</p>
    <p class="hint hidden" id="petaLibWarn">⚠ Peta gagal dimuat — tabel di bawah tetap menampilkan angka.</p>
  </div>
  <div class="grid-2">
    <div class="card anim-in-2" id="petaPanel"></div>
    <div class="card anim-in-2"><div class="card-head"><div><h3>Cara membaca peta</h3></div></div>
      <ul class="small" style="margin:0;padding-left:18px;line-height:1.7">
        <li><b>Warna poligon</b> menunjukkan jumlah klien Aktif Bimbingan (makin gelap = makin banyak, lihat legenda di bawah peta). Angka di dalam poligon = klien Aktif Bimbingan wilayah itu.</li>
        <li><b>Klik kecamatan</b> → peta zoom ke batas kecamatan itu &amp; menampilkan poligon kelurahannya, panel menampilkan rincian + tabel kelurahan.</li>
        <li><b>Klik kelurahan</b> → zoom ke batas kelurahan itu + rincian per program kelurahan itu.</li>
        <li><b>Aktif Bimbingan</b> = pembimbingan berjalan dengan dasar SK/penetapan. <b>Berakhir — Arsip</b> = pernah dibimbing lalu berakhir, atau bebas murni (belum pernah pembimbingan, Litmas selesai, masa pidana lewat). <b>Belum Aktif Bimbingan</b> = Litmas reintegrasi, belum pernah pembimbingan. <b>Litmas Saja</b> = Litmas non-reintegrasi. <b>Litmas</b> = jumlah Litmas dari klien wilayah itu (satu klien bisa punya &gt;1 Litmas).</li>
        <li>Gambar latar peta butuh internet; tanpa internet, peta latar kosong tapi poligon &amp; tabel tetap jalan.</li>
      </ul></div>
  </div>
  <div class="card anim-in-3"><div class="card-head"><div><h3>Jumlah per kecamatan</h3><p class="muted" style="margin:0"></p></div></div>
    <div class="table-wrap"><table><thead><tr><th>Kecamatan</th><th>Total</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Belum Aktif Bimbingan</th><th>Litmas</th><th></th></tr></thead><tbody>
    ${d.kecamatan.map(kc => `<tr><td><b>${esc(kc.nama)}</b></td><td>${kc.total}</td><td>${kc.aktif}</td><td>${kc.berakhir != null ? kc.berakhir : kc.selesai}</td><td>${kc.belum_aktif != null ? kc.belum_aktif : 0}</td><td>${kc.litmas}</td><td><button class="ghost sm" onclick="petaPilihWilayahByKec(${kc.id})">Lihat →</button></td></tr>`).join('')}
    <tr><td><b>Tanpa kecamatan</b> <span class="muted small">(kecamatan kosong di data)</span></td><td>${d.tanpaWilayah.total}</td><td>${d.tanpaWilayah.aktif}</td><td>${d.tanpaWilayah.berakhir != null ? d.tanpaWilayah.berakhir : d.tanpaWilayah.selesai}</td><td>${d.tanpaWilayah.belum_aktif != null ? d.tanpaWilayah.belum_aktif : 0}</td><td>${d.tanpaWilayah.litmas}</td><td></td></tr>
    <tr><td><b>Total</b></td><td><b>${d.total}</b></td><td><b>${d.kecamatan.reduce((s, k) => s + k.aktif, 0) + d.tanpaWilayah.aktif}</b></td><td><b>${d.kecamatan.reduce((s, k) => s + (k.berakhir != null ? k.berakhir : k.selesai), 0) + (d.tanpaWilayah.berakhir != null ? d.tanpaWilayah.berakhir : d.tanpaWilayah.selesai)}</b></td><td><b>${d.kecamatan.reduce((s, k) => s + (k.belum_aktif || 0), 0) + (d.tanpaWilayah.belum_aktif || 0)}</b></td><td><b>${d.kecamatan.reduce((s, k) => s + k.litmas, 0) + d.tanpaWilayah.litmas}</b></td><td></td></tr>
    </tbody></table></div></div>
  <details class="card anim-in-3"><summary style="cursor:pointer"><b>Jumlah per kelurahan (${kelSemua.length} kelurahan)</b> <span class="muted small">— klik untuk membuka</span></summary>
    <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Kelurahan</th><th>Kecamatan</th><th>Total</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Belum Aktif Bimbingan</th><th>Litmas</th></tr></thead><tbody>
    ${kelSemua.map(kl => `<tr><td><b>${esc(kl.nama)}</b></td><td>${esc(kl.kecNama)}</td><td>${kl.total}</td><td>${kl.aktif}</td><td>${kl.berakhir != null ? kl.berakhir : kl.selesai}</td><td>${kl.belum_aktif != null ? kl.belum_aktif : 0}</td><td>${kl.litmas}</td></tr>`).join('')}
    </tbody></table></div></details>`;
  animateCounters(v);
  if (mySeq !== NAV_SEQ) return; // v1.20.3 — basi: jangan sentuh panel/peta dokumen yang sedang tampil.
  petaTampilPanel(null);
  if (!INST.geojson_kecamatan || !INST.geojson_kelurahan || !PETA_PUSAT) return; // v1.46 — peta nonaktif rapi; panel + tabel tetap tampil
  const ok = await muatLeaflet();
  if (mySeq !== NAV_SEQ) return; // v1.20.3 — basi: jangan inisialisasi Leaflet di wadah tampilan lain.
  const wadah = document.getElementById('petaMap');
  // v2.05 — skeleton bidang peta dibuang tepat sebelum Leaflet
  // mengambil alih wadah (atau saat gagal: peringatan tampil,
  // tabel kecamatan yang sudah tampil tidak ditindih skeleton).
  if (wadah) wadah.innerHTML = '';
  if (!ok || !window.L || !wadah) { const w = document.getElementById('petaLibWarn'); if (w) w.classList.remove('hidden'); return; }
  try {
    const map = L.map('petaMap', { scrollWheelZoom: true }).setView(PETA_PUSAT, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' })
      .on('tileerror', () => { const w = document.getElementById('petaTileWarn'); if (w) w.classList.remove('hidden'); })
      .addTo(map);
    PETA.map = map;
    await muatGeoJSON();
    if (PETA.geoGagal) { const w = document.getElementById('petaGeoWarn'); if (w) w.classList.remove('hidden'); }
    petaGambarLayer();
    petaTampilSemua(); // semua kecamatan terlihat sejak awal, di semua lebar layar
    setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 300);
  } catch (e) {
    const wadahGagal = document.getElementById('petaMap');
    if (wadahGagal && !PETA.map) wadahGagal.innerHTML = ''; // v2.05 skeleton peta tidak tertinggal
    console.error('Peta gagal diinisialisasi:', e);
    const w = document.getElementById('petaLibWarn'); if (w) { w.classList.remove('hidden'); w.textContent = '⚠ Peta gagal diinisialisasi — tabel di bawah tetap menampilkan angka.'; }
  }
}
function petaPilihWilayahByKec(kecId) {
  const kec = PETA.data && PETA.data.kecamatan.find(k => k.id === kecId);
  if (!kec) return;
  petaPilihWilayah(kec, 'kecamatan');
  const el = document.getElementById('petaMap');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Klien & Registrasi (wizard) ---------- */
const KLIEN_FILTER = { q: '', program: '', kategori: '', pk_kosong: '', keaktifan: '', bebas_murni: '', akhir_30: '', tanpa_tgl_mulai: '', kecamatan: '', pk: '' };
let KLIEN_PAGE = 1; const KLIEN_LIMIT = 50; let KLIEN_TOTAL = 0; let KLIEN_ROWS = []; let KLIEN_PERKAT = null;
// v1.23 — cache nama klien yang sudah dimuat sesi ini (maks 2000) untuk
// saran instan toleran typo di browser; saran utama tetap dari server.
const KLIEN_NAMA_CACHE = new Map();
function cacheNamaKlien(rows) {
  for (const k of rows || []) {
    if (!k || k.id == null) continue;
    if (KLIEN_NAMA_CACHE.size >= 2000) { const pertama = KLIEN_NAMA_CACHE.keys().next().value; KLIEN_NAMA_CACHE.delete(pertama); }
    KLIEN_NAMA_CACHE.set(k.id, { id: k.id, nama: k.nama, no_registrasi: k.no_registrasi, no_register_lama: k.no_register_lama, no_registrasi_tampil: k.no_registrasi_tampil || null, kategori: k.kategori, tgl_daftar: k.tgl_daftar || null, created_at: k.created_at || null, pk_id: k.pk_id });
  }
}
// v1.24 — KLIEN_STATUSES (filter status tersimpan) DIHAPUS: status
// tersimpan bukan lagi sumber tampilan/hitungan; filter keaktifan
// (?keaktifan=aktif/belum_aktif/berakhir) adalah penggantinya.
let _klienSearchTimer = null;
function klienSearchInput(val) {
  KLIEN_FILTER.q = val;
  clearTimeout(_klienSearchTimer);
  _klienSearchTimer = setTimeout(() => { KLIEN_PAGE = 1; loadKlien(); }, 400);
}
function klienFilterChange(key, val) { KLIEN_FILTER[key] = val; KLIEN_PAGE = 1; loadKlien(); }
async function renderKlien(v) {
  KLIEN_PAGE = 1;
  const canReg = can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU']);
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Daftar Klien</h2><p class="muted" style="margin:0">Default hanya klien berjalan — klien Berakhir terarsip otomatis. Cari nama atau pilih filter <b>Arsip Berakhir</b> untuk melihat riwayatnya. Klik <b>Profil Klien 360</b> untuk detail klien.</p></div>
    <button class="ghost" onclick="show('klien')">↻ Muat ulang</button></div>
    <div class="toolbar">
      <div class="search"><input id="q" placeholder="Cari nama / no registrasi…" value="${esc(KLIEN_FILTER.q)}" oninput="klienSearchInput(this.value)"></div>
      <select onchange="klienFilterChange('program', this.value)"><option value="">Semua program</option>${Object.keys(PROGRAM_LABEL).map(s => `<option value="${esc(s)}" ${KLIEN_FILTER.program === s ? 'selected' : ''}>${programLabel(s)}</option>`).join('')}</select>
      <select onchange="klienFilterChange('kategori', this.value)"><option value="">Dewasa &amp; Anak</option><option ${KLIEN_FILTER.kategori === 'Dewasa' ? 'selected' : ''}>Dewasa</option><option ${KLIEN_FILTER.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select>
      <select onchange="klienFilterChange('keaktifan', this.value)" title="Klien berjalan = tanpa arsip Berakhir. Aktif Bimbingan = pembimbingan berjalan. Belum Aktif Bimbingan = Litmas reintegrasi, belum pernah pembimbingan. Arsip Berakhir = pernah pembimbingan lalu berakhir, atau bebas murni — riwayat tetap bisa dilihat. Litmas Saja = Litmas non-reintegrasi."><option value="">Klien berjalan (tanpa arsip)</option><option value="aktif" ${KLIEN_FILTER.keaktifan === 'aktif' ? 'selected' : ''}>Aktif Bimbingan</option><option value="belum_aktif" ${KLIEN_FILTER.keaktifan === 'belum_aktif' ? 'selected' : ''}>Belum Aktif Bimbingan</option><option value="litmas_saja" ${KLIEN_FILTER.keaktifan === 'litmas_saja' ? 'selected' : ''}>Litmas Saja</option><option value="arsip" ${KLIEN_FILTER.keaktifan === 'arsip' || KLIEN_FILTER.keaktifan === 'berakhir' ? 'selected' : ''}>Arsip Berakhir</option><option value="semua" ${KLIEN_FILTER.keaktifan === 'semua' ? 'selected' : ''}>Semua termasuk arsip</option></select>
      <select onchange="klienFilterChange('kecamatan', this.value)"><option value="">Semua kecamatan</option>${(REFS.kecamatan || []).map(x => `<option value="${x.id}" ${String(KLIEN_FILTER.kecamatan) === String(x.id) ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select>
      ${ME && ME.peran === 'PK' ? '' : `<select onchange="klienFilterChange('pk', this.value)"><option value="">Semua PK</option>${PKLIST.filter(p => !ME || ME.peran === 'KEPALA' || ME.peran === 'ADMIN_TU' || !p.seksi || p.seksi === ME.seksi).map(p => `<option value="${p.id}" ${String(KLIEN_FILTER.pk) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>`}
      ${bisaLihatPkKosong() ? `<label class="chk" title="Hanya klien impor yang PK-nya masih kosong"><input type="checkbox" ${KLIEN_FILTER.pk_kosong ? 'checked' : ''} onchange="klienFilterChange('pk_kosong', this.checked ? '1' : '')"> PK kosong</label>` : ''}
      <label class="chk" title="Klien Aktif Bimbingan yang masa bimbingannya berakhir dalam 30 hari"><input type="checkbox" ${KLIEN_FILTER.akhir_30 ? 'checked' : ''} onchange="klienFilterChange('akhir_30', this.checked ? '1' : '')"> Berakhir 30 hari</label>
      <label class="chk" title="Klien Aktif Bimbingan tanpa tanggal mulai pembimbingan"><input type="checkbox" ${KLIEN_FILTER.tanpa_tgl_mulai ? 'checked' : ''} onchange="klienFilterChange('tanpa_tgl_mulai', this.checked ? '1' : '')"> Tanpa tanggal mulai</label>
    </div>
    <div id="klienList">${skeletonSection('tabel')}</div>
  </div>
  ${canReg ? `<div class="card anim-in-2">
    <div class="card-head"><div><h3>Impor Klien (CSV)</h3><p class="muted small" style="margin:0">Kolom wajib: <b>nama + kategori + jenis program</b>. NIK yang sudah ada menjadi kedudukan baru klien lama.</p></div>
    ${tombolPreviewHTML('/api/import/template', '⬇ Unduh Template CSV', 'Template CSV Impor Klien')}</div>
    <div class="form-grid"><div><label>File CSV</label><input type="file" id="csvFile" accept=".csv,text/csv"></div></div>
    <p><button class="primary" onclick="submitImportCSV()">⬆ Impor CSV</button></p>
    <div id="importResult"></div>
  </div>` : ''}
  ${bisaBagianRegistrasi() ? `<p style="margin-top:14px"><button class="gold" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button></p>`
    : `<div class="card anim-in-2"><div class="notice" style="margin:0"><b>Registrasi dibuat oleh Bagian Registrasi</b> lewat Wizard Registrasi, lalu PK ditunjuk.</div></div>`}`;
  loadKlien();
}
async function loadKlien() {
  const el = $('#klienList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(KLIEN_PAGE), limit: String(KLIEN_LIMIT) });
  if (KLIEN_FILTER.q) qs.set('q', KLIEN_FILTER.q);
  if (KLIEN_FILTER.program) qs.set('program', KLIEN_FILTER.program);
  if (KLIEN_FILTER.kategori) qs.set('kategori', KLIEN_FILTER.kategori);
  if (KLIEN_FILTER.keaktifan) qs.set('keaktifan', KLIEN_FILTER.keaktifan);
  if (KLIEN_FILTER.bebas_murni) qs.set('bebas_murni', '1');
  if (KLIEN_FILTER.akhir_30) qs.set('akhir_30', '1');
  if (KLIEN_FILTER.tanpa_tgl_mulai) qs.set('tanpa_tgl_mulai', '1');
  if (KLIEN_FILTER.kecamatan) qs.set('kecamatan', KLIEN_FILTER.kecamatan);
  if (KLIEN_FILTER.pk) qs.set('pk', KLIEN_FILTER.pk);
  if (KLIEN_FILTER.pk_kosong) qs.set('pk_kosong', '1');
  try {
    const d = await api('/api/klien?' + qs.toString());
    const pg = pagedRows(d);
    KLIEN_ROWS = pg.rows; KLIEN_TOTAL = pg.total; KLIEN_PAGE = pg.page; KLIEN = pg.rows; KLIEN_PERKAT = d.perKategori || null;
    cacheNamaKlien(pg.rows);
    renderKlienTable(pg.totalPages);
    // v1.23 — hasil eksak kosong/sedikit (< 3 baris): tawarkan
    // "Mungkin maksud Anda" (pencarian toleran typo, cakupan = yang boleh
    // diakses pemakai, termasuk klien yang hanya ditunjuk lewat Litmas).
    if (KLIEN_FILTER.q && KLIEN_FILTER.q.trim().length >= 3 && pg.rows.length < 3) muatSaranNama(KLIEN_FILTER.q.trim());
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat klien: ${esc(e.message)}</div>`; }
}
/* v1.23 — "Mungkin maksud Anda" (Daftar Klien).
   UX: bila pencarian eksak menghasilkan 0–2 baris, tampil kotak saran di
   bawah tabel. Saran instan dari nama yang sudah dimuat sesi ini (Fuse
   browser, bila termuat), lalu saran server (/api/klien/saran-nama,
   cakupan penuh yang boleh diakses pemakai) menggabungkan + dedup.
   Klik saran → Profil Klien 360 klien itu (untuk PK, klien yang hanya ditunjuk
   lewat Litmas bisa dibuka sejak v1.23-F4). Lencana "via Litmas" menandai
   klien yang bukan caseload PK tersebut. */
async function muatSaranNama(q) {
  const el = $('#klienList'); if (!el) return;
  const token = q;
  const gambar = (daftar, sumber) => {
    const box = $('#saranNamaBox');
    if (!daftar.length) {
      // Server kosong tapi saran lokal sudah tampil: biarkan saran lokal.
      if (sumber === 'server' && !box) el.insertAdjacentHTML('beforeend', `<div id="saranNamaBox"><div class="card" style="margin-top:10px"><p class="muted small" style="margin:0">Tidak ada nama yang mirip dengan “${esc(q)}”.</p></div></div>`);
      return;
    }
    const html = `<div class="card saran-box" style="margin-top:10px"><p style="margin:0 0 6px"><b>Mungkin maksud Anda:</b> <span class="muted small">Nama mirip — klik untuk membuka Profil Klien 360.</span></p>
      <ul style="margin:0;padding-left:18px">${daftar.map(s => `<li style="margin:3px 0"><button class="linklike saran-item" onclick="show('profil',${s.id})"><b>${esc(s.nama)}</b></button> <span class="muted small">${esc(noRegTampil(s) || '')}${s.kategori ? ' • ' + esc(s.kategori) : ''}</span>${s.lewat_litmas ? ' <span class="badge info" title="Klien ini bukan beban kasus Anda — Anda ditunjuk sebagai PK di Litmas-nya">via Litmas</span>' : ''}</li>`).join('')}</ul></div>`;
    if (box) box.innerHTML = html;
    else el.insertAdjacentHTML('beforeend', `<div id="saranNamaBox">${html}</div>`);
  };
  // Lapisan instan (browser): nama yang sudah dimuat sesi ini.
  let lokal = [];
  try {
    if (window.Fuse && KLIEN_NAMA_CACHE.size) {
      const fuse = new window.Fuse([...KLIEN_NAMA_CACHE.values()], { keys: ['nama'], threshold: 0.4, ignoreLocation: true, minMatchCharLength: 2 });
      lokal = fuse.search(q, { limit: 5 }).map(r => ({ ...r.item, lewat_litmas: ME && ME.peran === 'PK' && String(r.item.pk_id) !== String(ME.id) ? 1 : 0 }));
    }
  } catch (e) { lokal = []; }
  if (lokal.length) gambar(lokal, 'lokal');
  // Lapisan server (cakupan penuh).
  try {
    const d = await api('/api/klien/saran-nama?q=' + encodeURIComponent(q));
    if (KLIEN_FILTER.q.trim() !== token || !$('#klienList')) return; // pengguna sudah mengetik ulang
    const gabung = [...(d.saran || []), ...lokal.filter(s => !((d.saran || []).some(x => x.id === s.id)))].slice(0, 5);
    gambar(gabung, 'server');
  } catch (e) { /* saran server gagal: saran lokal (bila ada) tetap tampil */ }
}
function renderKlienTable(totalPages) {
  const el = $('#klienList'); if (!el) return;
  const list = KLIEN_ROWS;
  if (!list.length) { el.innerHTML = emptyState('🔍', 'Tidak ada klien yang cocok', 'Coba ubah kata kunci, atau pilih filter Arsip Berakhir / Semua termasuk arsip bila kliennya sudah berakhir.'); return; }
  // v1.9 — saat filter "PK kosong" aktif, tampilkan tombol Penunjukan PK per baris.
  const bisaTetapkanPK = KLIEN_FILTER.pk_kosong && bisaBagianRegistrasi(); // v1.47 penunjukan PK hanya Bagian Registrasi
  el.innerHTML = `${KLIEN_PERKAT ? `<p class="hint" style="margin:0 0 8px"><span class="badge info">Dewasa ${KLIEN_PERKAT.Dewasa || 0}</span> <span class="badge violet">Anak ${KLIEN_PERKAT.Anak || 0}</span> <span class="muted">dari ${KLIEN_TOTAL} klien hasil filter saat ini</span></p>` : ''}<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Kategori</th><th>Program</th><th>PK</th><th>Risiko</th><th>Keaktifan</th><th class="actions">Aksi</th></tr></thead><tbody>
  ${list.map(k => `<tr>
    <td><div class="cell-name">${avatarKlienHTML(k, 'sm')}<div><b>${esc(k.nama)}</b> ${residivisBadge(k)} ${residivisGandaBadge(k)} ${k.keaktifan === 'aktif' ? '<span class="badge">Aktif Bimbingan</span>' : k.keaktifan === 'belum_aktif' ? '<span class="badge slate">Belum Aktif Bimbingan</span>' : ''} ${isContoh(k) ? '<span class="badge violet">CONTOH</span>' : ''}<span>${esc(noRegTampil(k))}${k.no_hp ? ' • HP ' + esc(k.no_hp) : ''}</span></div></div></td>
    <td>${kategoriBadge(k.kategori)}</td><td>${programLabel(k.jenis_program)}</td><td>${esc(k.pk_nama || '-')}</td>
    <td>${risikoBadge(k.asesmen_risiko)}</td><td>${keaktifanBadge(k)}</td>
    <td class="actions">${bisaTetapkanPK ? `<button class="gold sm" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button> ` : ''}<button class="ghost sm" onclick="show('profil',${k.id})">Profil Klien 360 →</button></td></tr>`).join('')}
  </tbody></table></div>${pagerHTML(KLIEN_TOTAL, KLIEN_PAGE, totalPages || 1, KLIEN_LIMIT, 'klien')}`;
}
async function submitImportCSV() {
  const f = $('#csvFile');
  if (!f || !f.files.length) { toast('Pilih file CSV dulu.', 'err'); return; }
  const fd = new FormData(); fd.append('file', f.files[0]);
  const box = $('#importResult'); if (box) box.innerHTML = '<p class="muted">Mengimpor…</p>';
  try {
    const r = await fetch('/api/import/klien', { method: 'POST', body: fd });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(t.error || ('HTTP ' + r.status));
    const errs = t.errors || [];
    if (box) box.innerHTML = `<div class="ok">Impor selesai: <b>${t.imported}</b> klien berhasil diimpor${t.kedudukan_ditambahkan ? `, <b>${t.kedudukan_ditambahkan}</b> kedudukan ditambahkan pada klien lama (NIK sudah ada)` : ''}, <b>${t.skipped}</b> baris dilewati.</div>`
      + (errs.length ? `<div class="table-wrap"><table><thead><tr><th>Baris</th><th>Alasan dilewati</th></tr></thead><tbody>${errs.map(e => `<tr><td>${esc(e.row)}</td><td>${esc(e.reason)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Tidak ada baris yang gagal.</p>');
    toast(`Impor selesai: ${t.imported} berhasil, ${t.skipped} dilewati.`);
    KLIEN_PAGE = 1; loadKlien();
  } catch (e) {
    if (box) box.innerHTML = '<div class="alert">' + esc(e.message) + '</div>';
    toast(e.message, 'err');
  }
}
// v1.48 — satu pintu registrasi: form lama 5 langkah di menu Klien
// dihapus; registrasi hanya lewat Wizard Registrasi 4 langkah.
/* ---------- v1.51: checklist verifikasi dihapus ---------- */
/* ---------- v1.3 SE 208: jenis penyerahan & Pos Bapas ---------- */
const JENIS_PENYERAHAN_LABEL = { LITMAS: 'Permintaan Litmas', PENDAMPINGAN: 'Permintaan Pendampingan', PUTUSAN_HAKIM: 'Penetapan/Putusan Hakim', SK_PB: 'SK PB', PELIMPAHAN: 'Pelimpahan Bimbingan' };

/* ---------- Profil Klien 360 ---------- */
async function profil(id) {
  const mySeq = NAV_SEQ; // v1.20.3 — token navigasi (profil dipanggil dari show('profil') atau situs re-render).
  setPage('Profil Klien 360', 'Ringkasan & timeline klien');
  const v = $('#appView');
  v.innerHTML = skeleton(3, false, 'profil');
  try { CUR_KLIEN = await api('/api/klien/' + id); window._klienId = id; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat profil: ${esc(e.message)}</div><p><button class="ghost" onclick="show('klien', undefined, {kembali:true})">← Kembali ke daftar klien</button></p>`; return; }
  try { CUR_KLIEN.pelimpahan = await api('/api/klien/' + id + '/pelimpahan'); } catch (e) { CUR_KLIEN.pelimpahan = CUR_KLIEN.pelimpahan || []; }
  // v1.4: penjamin & tugas — pakai field dari GET /api/klien/:id bila ada, fallback ke endpoint khusus
  if (!Array.isArray(CUR_KLIEN.penjamin)) { try { CUR_KLIEN.penjamin = await api('/api/klien/' + id + '/penjamin'); } catch (e) { CUR_KLIEN.penjamin = []; } }
  if (!Array.isArray(CUR_KLIEN.tugas)) { try { CUR_KLIEN.tugas = pagedRows(await api('/api/tugas?klien_id=' + id)).rows; } catch (e) { CUR_KLIEN.tugas = []; } }
  if (mySeq !== NAV_SEQ) return; // v1.20.3 — basi: jangan tulis profil ke tampilan lain.
  renderProfile();
  muatSectionProfil360V206(id);
}
// v1.11 — Timeline Alur di Profil Klien 360: semua alur klien ini (satu usulan =
// satu alur; klien lama dengan usulan berikutnya punya beberapa alur),
// masing-masing dengan event-nya, kronologis.
async function loadAlurTimelineSection(id) {
  if (!document.getElementById('alurTimelineSection')) return;
  try {
    const d = await api('/api/alur?klien_id=' + id);
    // v2.06 — tulis ke elemen TERKINI: re-render Profil (ganti
    // tab / simpan lalu profil dimuat ulang) mengganti simpul
    // section selagi loader menunggu, menulis ke simpul lama
    // yang sudah lepas membuat skeleton section baru nyangkut.
    const el = document.getElementById('alurTimelineSection');
    if (!el || !CUR_KLIEN || String(CUR_KLIEN.id) !== String(id)) return;
    const rows = Array.isArray(d) ? d : (d.rows || []);
    if (!rows.length) { el.innerHTML = '<div class="divider"></div><h3>Timeline Alur</h3><p class="muted small">Belum ada alur kasus.</p>'; return; }
    el.innerHTML = `<div class="divider"></div><h3>Timeline Alur (${rows.length})</h3>
    ${rows.map(a => `<div style="margin-bottom:14px"><div class="card-head"><div><b>${esc(a.jenis_usulan || '')}</b> ${alurTahapBadge(a.tahap_monitoring || a.tahap)} <span class="muted small">${a.litmas_no ? 'Litmas ' + esc(a.litmas_no) + ' • ' : ''}${a.surat_tugas ? 'Surat tugas ' + esc(a.surat_tugas.nomor) + ' • ' : ''}PK ${esc(a.pk_nama || '-')}</span></div><button class="ghost sm noprint" onclick="show('alur',${a.id})">Lihat Alur →</button></div>
    ${(a.events || []).length ? `<ul class="timeline">${a.events.map(e => `<li>${alurEventIcon(e.jenis)} <b>${esc(e.judul)}</b><br><span class="muted small">${fmtTgl(e.created_at)}${e.actor_nama ? ' oleh ' + esc(e.actor_nama) : ''}${e.catatan ? '<br>' + esc(e.catatan) : ''}</span></li>`).join('')}</ul>` : '<p class="muted small">Belum ada event.</p>'}</div>`).join('')}`;
  } catch (e) {
    const el = document.getElementById('alurTimelineSection');
    if (el && CUR_KLIEN && String(CUR_KLIEN.id) === String(id))
      el.innerHTML = '<div class="divider"></div><h3>Timeline Alur</h3><p class="muted small">Gagal memuat timeline alur.</p>';
  }
}
// v2.06 — satu pintu muat section async tab Ringkasan Profil
// 360 (Orientasi, Tahap, Timeline): dipakai profil() dan
// setProfileTab('ringkasan'). Sebelumnya ganti tab kembali ke
// Ringkasan hanya memuat ulang Timeline, jadi skeleton
// Orientasi + Tahap di atas Timeline nyangkut selamanya
// (temuan Fayhsa 19 Des 2026). Setiap render Ringkasan wajib
// lewat sini.
function muatSectionProfil360V206(id) {
  loadOrientasiSection(id);
  loadTahapSection(id);
  loadAlurTimelineSection(id);
}
function setProfileTab(tab) { CUR_TAB = tab; renderProfile(); if (tab === 'ringkasan' && CUR_KLIEN) muatSectionProfil360V206(CUR_KLIEN.id); }
function renderProfile() {
  const k = CUR_KLIEN, v = $('#appView'); if (!k) return;
  const ks = (k.kerja_sosial || [])[0];
  const ksPct = ks && ks.total_jam ? Math.round(ks.jam_selesai / ks.total_jam * 100) : 0;
  const tabs = [['ringkasan', 'Ringkasan'], ['litmas', 'Litmas'], ['pendampingan', 'Pendampingan Anak'], ['jadwal', 'Jadwal & Bimbingan'], ['dokumen', 'Dokumen'], ['timeline', 'Timeline']];
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="profile-head">
      <div>${k.foto_url ? `<span data-preview-url="/api/klien/${k.id}/foto" data-preview-judul="Foto Klien — ${esc(k.nama || '')}" data-preview-nama="Foto Klien.jpg" title="Klik untuk pratinjau" style="cursor:pointer;display:inline-block">${avatarKlienHTML(k, 'lg')}</span>` : avatarKlienHTML(k, 'lg')}
      ${k.boleh_upload_foto ? `<div class="btn-row noprint" style="margin-top:8px"><label class="ghost sm" style="cursor:pointer">${k.foto_url ? 'Ganti Foto' : 'Unggah Foto'}<input type="file" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="unggahFotoKlien(${k.id}, this)"></label>${k.foto_url ? `<button class="ghost sm" onclick="hapusFotoKlien(${k.id})">Hapus Foto</button>` : ''}</div>` : ''}</div>
      <div class="grow">
        <button class="ghost sm noprint" onclick="show('klien', undefined, {kembali:true})">← Kembali</button>
        <h2 style="margin-top:8px">${esc(k.nama)} ${residivisBadge(k)} ${residivisGandaBadge(k)} ${isContoh(k) ? '<span class="badge violet">CONTOH</span>' : ''}</h2>
        <p class="muted" style="margin:0">No Registrasi <b style="color:var(--ink)">${esc(noRegTampil(k))}</b> • ${esc(k.kategori)} • PK: <b style="color:var(--ink)">${esc(k.pk_nama || '-')}</b></p>
        <div class="info-chips">${keaktifanBadge(k)} ${risikoBadge(k.asesmen_risiko)}${k.keaktifan === 'aktif' ? ` <span class="chip">${programLabel(k.jenis_program)}</span><span class="chip">Periode ${fmtTgl(k.tgl_mulai)} – ${fmtTgl(k.tgl_akhir)}</span>` : ''}${(k.tidak_lapor_berturut || 0) >= 3 ? '<span class="badge danger">Tidak wajib lapor 3x berturut-turut — dapat diusulkan pencabutan</span>' : ''}</div>
      </div>
      <div class="btn-row noprint">
        ${k.boleh_alih_pk ? `<button class="gold" onclick="openAlihPkKlienModal()">⇄ ${k.pk_pembimbingan && k.pk_pembimbingan.nama ? 'Alihkan ke PK Lain' : 'Tunjuk PK Pembimbingan'}</button>` : ''}
        <button class="primary" onclick="cetakLaporanKlien()">🖨 Cetak Laporan Klien Ini</button>
        ${bisaArsip() && !k.arsip_pada ? `<button class="ghost" onclick="openArsipModal('klien', ${k.id}, '${esc(k.nama)}', 'profil')">Arsipkan Klien</button>` : ''}
        ${bisaArsip() && k.arsip_pada ? `<button class="primary" onclick="pulihkanArsip('klien', ${k.id}, '${esc(k.nama)}', 'profil')">Pulihkan dari Arsip</button>` : ''}
      </div>
    </div>
    ${!k.arsip_pada && klienArsipBerakhirUI(k) ? `<p class="notice"><b>Berakhir — Arsip.</b> Riwayat tetap utuh; label arsip hilang otomatis bila ada episode baru lewat Registrasi.</p>` : ''}
    ${k.arsip_pada ? `<p class="notice"><b>Terarsip (salah input)</b> sejak ${esc(String(k.arsip_pada).slice(0, 16))}${k.arsip_alasan ? ' — ' + esc(k.arsip_alasan) : ''}. Pulihkan lewat tombol di atas bila bukan salah input.</p>` : ''}
    <div class="divider"></div>
    <div class="section-label" style="margin-top:0">Alur proses klien ini</div>
    ${stepperHTML(k)}
  </div>
  <div class="card anim-in-2">
    <div class="tabs noprint">${tabs.map(([t, l]) => `<button class="${CUR_TAB === t ? 'active' : ''}" onclick="setProfileTab('${t}')">${l}${t === 'litmas' ? ` (${(k.litmas || []).length})` : t === 'pendampingan' ? ` (${(k.pendampingan || []).length})` : t === 'jadwal' ? ` (${(k.jadwal || []).length})` : t === 'dokumen' ? ` (${(k.dokumen || []).length})` : ''}</button>`).join('')}</div>
    <div id="tabBody">${tabBodyHTML(k, ks, ksPct)}</div>
  </div>
`;
  const f = $('#dokForm');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f);
    const r = await fetch('/api/klien/' + k.id + '/dokumen', { method: 'POST', body: fd });
    if (!r.ok) { const t = await r.json().catch(() => ({})); toast(t.error || 'Upload gagal', 'err'); }
    else { toast('Dokumen berhasil diunggah.'); if (CUR_VIEW !== 'profil') return; await profil(k.id); }
  };
}
// v1.38 — data penjamin tahap Litmas kosong sama sekali (semua field
// kosong): tampilkan keadaan kosong yang jelas, bukan deretan '-'.
// Data sebagian (mis. nama kosong tapi KTP terisi) tetap ditampilkan
// apa adanya supaya yang sudah tercatat tidak hilang dari layar.
function penjaminLitmasKosong(pen) {
  if (!pen) return true;
  // Semua field penjamin Litmas + cadangan klien (hubungan/hp):
  // terisi satu saja = ada data, bukan kosong.
  return !['penjamin_nama', 'penjamin_hubungan', 'penjamin_ktp', 'penjamin_kk',
    'penjamin_alamat', 'penjamin_tempat_tgl_lahir', 'penjamin_telp', 'penjamin_hp']
    .some(f => String(pen[f] || '').trim()) && !pen.penjamin_pernyataan;
}
// Litmas ber-data penjamin apa pun (bukan hanya ber-nama): 37 klien
// DB terintegrasi punya KTP/KK/alamat/pernyataan tanpa nama dan 8
// klien lain hanya hubungan/tempat-tgl-lahir/telp — data sebagian
// itu harus tampil, bukan dianggap kosong.
function penjaminLitmasDari(k) {
  // v1.50 — penjamin dibaca dari tabel penjamin: tertaut Litmas
  // terbaru / penjamin aktif klien; salinan lama hanya arsip.
  const dariTertaut = (pj) => pj ? {
    penjamin_nama: pj.nama, penjamin_hubungan: pj.hubungan, penjamin_ktp: pj.no_ktp,
    penjamin_kk: pj.no_kk, penjamin_alamat: pj.alamat,
    penjamin_tempat_tgl_lahir: [pj.tempat_lahir, pj.tgl_lahir ? fmtTgl(pj.tgl_lahir) : ''].filter(Boolean).join(', ') || null,
    penjamin_telp: pj.no_telp, penjamin_pernyataan: pj.surat_pernyataan_kesanggupan,
  } : null;
  const litTertaut = ((k && k.litmas) || []).find(l => l.penjamin_tertaut);
  if (litTertaut) return dariTertaut(litTertaut.penjamin_tertaut);
  if (k && k.penjamin_aktif) return dariTertaut(k.penjamin_aktif);
  const aktif = ((k && k.penjamin) || []).find(x => (x.status || 'Aktif') === 'Aktif');
  if (aktif) return dariTertaut(aktif);
  return ((k && k.litmas) || []).find(l => !penjaminLitmasKosong(l)) || null;
}
// v2.24 — SATU sumber penjamin Profil 360 (ringkasan, seksi
// Penjamin, cetak laporan, modal pengingat): penjamin AKTIF.
// Penjamin tertaut Litmas lama tidak lagi menutupi penjamin aktif,
// jadi nomor HP yang terlihat selalu nomor penjamin aktif.
// Data sebagian tahap Litmas hanya cadangan bila belum ada
// penjamin aktif, supaya catatan lama tidak hilang dari layar.
function penjaminAktifProfil(k) {
  if (!k) return null;
  if (k.penjamin_aktif) return k.penjamin_aktif;
  return ((k.penjamin || []).find(x => (x.status || 'Aktif') === 'Aktif')) || null;
}
function penjaminProfilDari(k) {
  const aktif = penjaminAktifProfil(k);
  if (!aktif) return penjaminLitmasDari(k);
  return {
    penjamin_id: aktif.id, penjamin_aktif_profil: true,
    penjamin_nama: aktif.nama, penjamin_hubungan: aktif.hubungan,
    penjamin_ktp: aktif.no_ktp, penjamin_kk: aktif.no_kk,
    penjamin_alamat: aktif.alamat,
    penjamin_tempat_tgl_lahir: [aktif.tempat_lahir, aktif.tgl_lahir ? fmtTgl(aktif.tgl_lahir) : ''].filter(Boolean).join(', ') || null,
    penjamin_telp: aktif.no_telp, penjamin_pernyataan: aktif.surat_pernyataan_kesanggupan,
  };
}
function penjaminKosongHTML(teks, sub) {
  return `<div class="penjamin-kosong" role="status"><b>${esc(teks)}</b><span>${esc(sub)}</span></div>`;
}
// v1.59+v2.19 — unggah/ganti foto lewat editor crop bersama +
// hapus foto + perbarui nomor HP (Profil Klien 360).
// Gerbang sesungguhnya di server; tombol hanya tampil bila server
// menandai boleh_upload_foto / boleh_update_no_hp untuk pemakai ini.
function unggahFotoKlien(kid, input) {
  // v2.19 — satu pintu editor crop yang sama dengan foto profil
  // (geser + zoom + pratinjau lingkaran, batal tidak menimpa).
  // Gerbang hak foto klien tetap di server endpoint existing.
  return bukaEditorCropFoto(input, { jenis: 'klien', kid });
}
async function hapusFotoKlien(kid) {
  if (!confirm('Hapus foto klien ini dari Profil Klien 360 dan daftar klien?')) return;
  try {
    await api('/api/klien/' + kid + '/foto', { method: 'DELETE' });
    toast('Foto klien dihapus.');
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
function openUpdateNoHpModal(kid) {
  const k = CUR_KLIEN;
  if (!k || Number(k.id) !== Number(kid)) { toast('Buka Profil Klien 360 klien ini dulu.', 'err'); return; }
  openModal('Perbarui Nomor HP — ' + k.nama,
    `<p class="hint">Nomor lama tidak dihapus — tersimpan sebagai riwayat nomor lama. Nomor baru menjadi nomor aktif.</p>
     <div class="form-grid"><div><label>Nomor HP aktif saat ini</label><input value="${esc(k.no_hp || '-')}" disabled></div>
     <div><label>Nomor HP baru</label><input id="hpBaruKlien" type="tel" inputmode="tel" data-no-hp placeholder="cth: 081234567890"></div></div>
     ${riwayatNoHpHTML(k)}`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="simpanNoHpKlien(${k.id})">Simpan Nomor HP</button>`);
}
async function simpanNoHpKlien(kid) {
  const el = document.getElementById('hpBaruKlien');
  const no_hp = el ? el.value.trim() : '';
  if (!no_hp) { toast('Isi nomor HP baru dulu.', 'err'); return; }
  try {
    await api('/api/klien/' + kid + '/no-hp', { method: 'PUT', body: JSON.stringify({ no_hp }) });
    closeModal();
    toast('Nomor HP klien diperbarui — nomor lama tersimpan sebagai riwayat.');
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
// v2.24 — pengingat wajib lapor WhatsApp: SATU pintu aksi di
// Profil 360 tab Jadwal & Bimbingan (tempat jadwal berikutnya
// terlihat + nomor HP/penjamin klien ini ada di profil yang
// sama; Agenda/Pembimbingan tetap daftar, tidak dobel tombol).
// Tanggal + dasar dari server (definisi berikutnya yang sama);
// nomor klien kosong diisi di modal ini lewat PUT no-hp
// existing (riwayat nomor lama tersimpan) lalu pengingat
// dikirim; pilihan penjamin memakai penjamin aktif, nomor
// penjamin kosong diarahkan ke pintu penjamin existing
// (Bagian Registrasi) — tidak ada nomor karangan.
function dasarWajlapTeksUI(d) {
  if (!d || !d.dasar) return 'dasar jadwal belum tercatat';
  if (d.dasar_jenis === 'tercatat') return '1 bulan dari wajib lapor terakhir ' + fmtTgl(d.dasar);
  if (d.dasar_jenis === 'register') return 'berjangkar tanggal register ' + fmtTgl(d.dasar);
  return 'berjangkar tanggal mulai ' + fmtTgl(d.dasar);
}
async function openPengingatWajlapModal(kid, penerimaAwal) {
  const k = CUR_KLIEN;
  if (!k || Number(k.id) !== Number(kid)) { toast('Buka Profil Klien 360 klien ini dulu.', 'err'); return; }
  let d;
  try { d = await api('/api/klien/' + kid + '/wajib-lapor-berikutnya'); }
  catch (e) { toast(e.message, 'err'); return; }
  const penjamin = k.penjamin_aktif || null;
  const nomorKlienAda = !!String(k.no_hp || '').trim();
  const nomorPenjaminAda = !!(penjamin && String(penjamin.no_telp || '').trim());
  const penerima = penerimaAwal === 'penjamin' || penerimaAwal === 'klien'
    ? penerimaAwal : (nomorKlienAda || !nomorPenjaminAda ? 'klien' : 'penjamin');
  const isi = !d.tanggal
    ? `<p class="hint">${esc(d.pesan || 'Tanggal wajib lapor berikutnya belum bisa ditentukan.')}</p>`
    : `<p class="hint">Wajib lapor berikutnya: <b>${fmtTgl(d.tanggal)}</b> (${esc(dasarWajlapTeksUI(d))})${d.lewat ? ' — <b>sudah lewat</b> dan belum tercatat hadir' : ''}${d.digeser ? `; tanggal asli ${fmtTgl(d.tanggal_asli)} jatuh hari libur, digeser ke hari kerja berikutnya` : ''}. Pengingat WhatsApp dikirim ke nomor yang dipilih.</p>
     <div class="form-grid">
       <div><label>Kirim pengingat ke</label>
         <label class="chk"><input type="radio" name="wajlapPenerima" value="klien" ${penerima === 'klien' ? 'checked' : ''} onchange="pengingatWajlapPilih()"> Nomor HP klien</label>
         <label class="chk"><input type="radio" name="wajlapPenerima" value="penjamin" ${penerima === 'penjamin' ? 'checked' : ''} onchange="pengingatWajlapPilih()"> Nomor HP penjamin${penjamin ? ' (' + esc(penjamin.nama || '-') + ')' : ''}</label>
       </div>
       <div id="wajlapNomorKlien" ${penerima === 'klien' ? '' : 'style="display:none"'}>
         ${nomorKlienAda
           ? `<label>Nomor HP klien tercatat</label><input value="${esc(k.no_hp)}" disabled>`
           : `<label>Nomor HP klien belum ada — isi dulu</label><input id="wajlapHpKlien" type="tel" inputmode="tel" data-no-hp placeholder="cth: 081234567890"><p class="hint">Nomor tersimpan sebagai nomor aktif (riwayat nomor lama tetap tersimpan), lalu pengingat dikirim ke nomor ini.</p>`}
       </div>
       <div id="wajlapNomorPenjamin" ${penerima === 'penjamin' ? '' : 'style="display:none"'}>
         ${!penjamin
           ? `<label>Penjamin aktif</label><p class="hint">Belum ada penjamin aktif tercatat untuk klien ini.${bisaBagianRegistrasi() ? ' Tambahkan lewat tombol berikut, lalu kirim pengingatnya.' : ' Minta Bagian Registrasi melengkapi data penjamin di seksi Penjamin (tab Ringkasan), atau kirim pengingat ke nomor klien.'}</p>${bisaBagianRegistrasi() ? `<button class="ghost sm" onclick="openPenjaminModal(${k.id})">+ Tambah Penjamin</button>` : ''}`
           : nomorPenjaminAda
             ? `<label>Nomor HP penjamin tercatat</label><input value="${esc(penjamin.no_telp)}" disabled><p class="hint">Kalimat pengingat disesuaikan untuk penjamin: menyapa penjamin dan meminta mengingatkan/mendampingi ${esc(k.nama || 'klien')}.</p>`
             : `<label>Nomor HP penjamin</label><p class="hint">Nomor HP penjamin aktif (${esc(penjamin.nama || '-')}) belum diisi.${bisaBagianRegistrasi() ? ' Lengkapi lewat tombol berikut, lalu kirim pengingatnya.' : ' Minta Bagian Registrasi melengkapinya di seksi Penjamin (tab Ringkasan), atau kirim pengingat ke nomor klien.'}</p>${bisaBagianRegistrasi() ? `<button class="ghost sm" onclick="openUbahPenjaminModal(${k.id}, ${penjamin.id})">Lengkapi Nomor Penjamin</button>` : ''}`}
       </div>
     </div>`;
  openModal('Kirim Pengingat Wajib Lapor — ' + k.nama, isi,
    `<button class="ghost" onclick="closeModal()">Batal</button>${d.tanggal ? `<button class="primary" id="wajlapKirimBtn" onclick="kirimPengingatWajlap(${k.id})">Kirim Pengingat WhatsApp</button>` : ''}`);
}
function pengingatWajlapPilih() {
  const terpilih = document.querySelector('input[name="wajlapPenerima"]:checked');
  const penerima = terpilih ? terpilih.value : 'klien';
  const elKlien = document.getElementById('wajlapNomorKlien');
  const elPenjamin = document.getElementById('wajlapNomorPenjamin');
  if (elKlien) elKlien.style.display = penerima === 'klien' ? '' : 'none';
  if (elPenjamin) elPenjamin.style.display = penerima === 'penjamin' ? '' : 'none';
}
async function kirimPengingatWajlap(kid) {
  const k = CUR_KLIEN;
  if (!k || Number(k.id) !== Number(kid)) { toast('Buka Profil Klien 360 klien ini dulu.', 'err'); return; }
  const terpilih = document.querySelector('input[name="wajlapPenerima"]:checked');
  const penerima = terpilih ? terpilih.value : 'klien';
  const btn = document.getElementById('wajlapKirimBtn');
  try {
    if (penerima === 'klien' && !String(k.no_hp || '').trim()) {
      const el = document.getElementById('wajlapHpKlien');
      const no_hp = el ? el.value.trim() : '';
      if (!no_hp) { toast('Isi nomor HP klien dulu, atau pilih kirim ke penjamin.', 'err'); return; }
      const simpan = await api('/api/klien/' + kid + '/no-hp', { method: 'PUT', body: JSON.stringify({ no_hp }) });
      k.no_hp = (simpan && simpan.no_hp) || no_hp;
      if (simpan && simpan.riwayat_no_hp) k.riwayat_no_hp = simpan.riwayat_no_hp;
    }
    if (penerima === 'penjamin') {
      const penjamin = k.penjamin_aktif || null;
      if (!penjamin) { toast('Belum ada penjamin aktif tercatat — lengkapi data penjamin dulu, atau kirim ke nomor klien.', 'err'); return; }
      if (!String(penjamin.no_telp || '').trim()) { toast('Nomor HP penjamin belum diisi — lengkapi dulu lewat seksi Penjamin, atau kirim ke nomor klien.', 'err'); return; }
    }
    if (btn) { btn.disabled = true; btn.textContent = 'Mengirim…'; }
    const r = await api('/api/klien/' + kid + '/wajib-lapor/pengingat',
      { method: 'POST', body: JSON.stringify({ penerima }) });
    if (r && r.ok && r.status === 'TERKIRIM') {
      closeModal();
      toast('Pengingat wajib lapor ' + fmtTgl(r.tanggal) + ' terkirim ke ' + (penerima === 'penjamin' ? 'penjamin' : 'klien') + '.');
    } else {
      toast('Pengingat belum terkirim: ' + ((r && r.alasan) || 'pengiriman gagal — coba kirim ulang'), 'err');
      await openPengingatWajlapModal(kid, penerima);
    }
  } catch (e) {
    toast(e.message, 'err');
    if (btn) { btn.disabled = false; btn.textContent = 'Kirim Pengingat WhatsApp'; }
  }
}
function tabBodyHTML(k, ks, ksPct) {
  if (CUR_TAB === 'ringkasan') {
    // v1.96 — Ringkasan clean: info penting saja, field kosong tidak
    // ditampilkan (bukan deretan '-'), tidak ada blok dobel (Data
    // Migrasi dilipat ke Perkara/Tahapan; penjamin ringkas di atas,
    // kelola + riwayatnya di seksi Penjamin bawah). Periode/Program
    // hanya Aktif Bimbingan (v1.80), badge Berakhir — Arsip (v1.93)
    // dan risiko Belum dinilai/Sidang TPP (v1.95) di kepala profil.
    const kdTahapPidana = [...(k.kedudukan || [])].reverse().find(x => x.tgl_mulai_ditahan || x.tgl_sepertiga || x.tgl_setengah || x.tgl_duapertiga || x.tgl_ekspirasi) || {};
    const tahapanPidanaBaris = [['Mulai Ditahan', kdTahapPidana.tgl_mulai_ditahan], ['1/3 Masa Pidana', kdTahapPidana.tgl_sepertiga], ['1/2 Masa Pidana', kdTahapPidana.tgl_setengah], ['2/3 Masa Pidana', kdTahapPidana.tgl_duapertiga], ['Ekspirasi', kdTahapPidana.tgl_ekspirasi || (k.keaktifan === 'aktif' ? k.tgl_akhir : null)]].filter(([, t]) => t);
    const penjaminLitmas = penjaminProfilDari(k);
    const pen = penjaminLitmas || k;
    const ada = v => v !== null && v !== undefined && String(v).trim() !== '' && String(v).trim() !== '-';
    const baris = (label, nilai) => ada(nilai) ? `<dt>${label}</dt><dd>${nilai}</dd>` : '';
    const ttl = [k.tempat_lahir, k.tgl_lahir ? fmtTgl(k.tgl_lahir) : ''].filter(Boolean).join(', ');
    const identitas = [
      baris('NIK', esc(k.nik || '')),
      baris('Tempat, tgl lahir', esc(ttl) + (k.tgl_lahir ? ` <span class="muted">(${umurLabel(k.tgl_lahir)})</span>` : '')),
      baris('Jenis kelamin', k.jenis_kelamin === 'P' ? 'Perempuan' : k.jenis_kelamin === 'L' ? 'Laki-laki' : ''),
      baris('Agama', esc(k.agama || '')),
      baris('Pekerjaan', esc(k.pekerjaan || '')),
      baris('Pendidikan', esc(k.pendidikan_terakhir || '')),
      baris('Minat dan bakat', esc(k.minat_bakat || '')),
      baris('Kewarganegaraan', esc(k.kewarganegaraan || '')),
      k.residivis ? baris('Residivis', 'Ya') : '',
      baris('Riwayat medis', esc(k.riwayat_medis || '')),
      baris('Alamat', esc(k.alamat || '')),
      ada(k.no_hp) || k.boleh_update_no_hp ? `<dt>No HP</dt><dd>${esc(k.no_hp || '-')}${riwayatNoHpHTML(k)}${k.boleh_update_no_hp ? `<div class="btn-row noprint" style="margin-top:6px"><button class="ghost sm" onclick="openUpdateNoHpModal(${k.id})">Perbarui Nomor HP</button></div>` : ''}</dd>` : '',
    ].join('');
    // v2.24 — nomor HP penjamin aktif selalu kelihatan di
    // ringkasan: terisi tampil nomornya, kosong tampil jujur
    // "Belum ada nomor" + jalan isi lewat pintu existing
    // (Ubah Penjamin, Bagian Registrasi/Admin TU). Hak baca
    // mengikuti saringan profil server yang sudah ada.
    const noHpPenjamin = String(pen.penjamin_telp || pen.penjamin_hp || '').trim();
    const jalanIsiNoPenjamin = noHpPenjamin ? '' : (pen.penjamin_id && bisaBagianRegistrasi()
      ? `<div class="btn-row noprint ringkas-aksi"><button class="ghost sm" onclick="openUbahPenjaminModal(${k.id}, ${pen.penjamin_id})">Lengkapi Nomor Penjamin</button></div>`
      : '<div class="meta">Minta Bagian Registrasi melengkapinya di seksi Penjamin di bawah.</div>');
    const penjaminRingkas = penjaminLitmasKosong(pen)
      ? penjaminKosongHTML('Belum ada penjamin tercatat', bisaBagianRegistrasi() ? 'Tambahkan lewat tombol + Tambah Penjamin di seksi Penjamin di bawah.' : 'Minta Bagian Registrasi mencatat penjamin klien ini.')
      : `<dl class="kv">${[
        ada(pen.penjamin_nama) ? `<dt>Nama</dt><dd>${esc(pen.penjamin_nama)}${pen.penjamin_aktif_profil ? ' <span class="badge">Penjamin aktif</span>' : ''}</dd>` : '',
        pen.penjamin_hubungan ? `<dt>Hubungan</dt><dd>${esc(pen.penjamin_hubungan)}</dd>` : '',
        `<dt>No HP penjamin</dt><dd>${noHpPenjamin ? esc(noHpPenjamin) : '<span class="ringkas-kosong">Belum ada nomor</span>'}${jalanIsiNoPenjamin}</dd>`,
        baris('Alamat', esc(pen.penjamin_alamat || '')),
        // Data sebagian tanpa nama tetap terlihat (v1.38).
        !ada(pen.penjamin_nama) ? baris('No KTP', esc(pen.penjamin_ktp || '')) + baris('No KK', esc(pen.penjamin_kk || '')) + baris('Tempat, tgl lahir', esc(pen.penjamin_tempat_tgl_lahir || '')) : '',
        pen.penjamin_pernyataan ? baris('Pernyataan penjamin', 'Sudah diterima') : '',
      ].join('')}</dl>`;
    const perkaraTambahan = (n) => {
      const g = f => k[f + '_' + n];
      if (![g('perkara_tambahan'), g('no_putusan_tambahan'), g('tgl_putusan_tambahan'), g('vonis_tambahan'), g('denda_tambahan'), g('subsider_tambahan'), g('uang_pengganti_tambahan'), g('subsider_uang_pengganti_tambahan')].some(ada)) return '';
      const rincian = [g('perkara_tambahan'), g('no_putusan_tambahan') ? 'putusan ' + g('no_putusan_tambahan') : '',
        g('tgl_putusan_tambahan') ? fmtTgl(g('tgl_putusan_tambahan')) : '', g('vonis_tambahan') ? 'vonis ' + g('vonis_tambahan') : '',
        g('denda_tambahan') ? 'denda ' + g('denda_tambahan') : '', g('subsider_tambahan') ? 'subsider ' + g('subsider_tambahan') : '',
        g('uang_pengganti_tambahan') ? 'uang pengganti ' + g('uang_pengganti_tambahan') : '',
        g('subsider_uang_pengganti_tambahan') ? 'subsider UP ' + g('subsider_uang_pengganti_tambahan') : ''].filter(Boolean).join(' • ');
      return baris('Perkara tambahan ' + n, esc(rincian));
    };
    const pasalTindak = [esc(k.tindak_nama || (k.ref_tindak_pidana && (k.ref_tindak_pidana.nama_baku || k.ref_tindak_pidana.perkara)) || ''),
      pasalRefHTML(k.ref_tindak_pidana, k.pasal ? 'Pasal ' + k.pasal : null),
      k.uu && !(k.pasal || '').includes(k.uu) ? esc(k.uu) : ''].filter(x => ada(String(x).replace(/<[^>]+>/g, ''))).join(' — ');
    const perkara = [
      baris('Pasal &amp; tindak pidana', pasalTindak + (k.kategori_tindak_pidana ? `<div class="meta">Kategori: ${esc(k.kategori_tindak_pidana)}</div>` : '')),
      baris('Lama pidana / vonis', esc([k.lama_pidana, k.vonis].filter(ada).join(' • '))),
      baris('Asal UPT', esc(k.asal || '')),
      baris('No register Lapas/Rutan', esc(k.no_register_lapas_rutan || '')),
      baris('Perkara utama', esc(k.perkara_utama || '')),
      k.perkara_lain ? baris('Perkara lain', 'Ya' + (ada(k.perkara_lain_rincian) ? ' — ' + esc(k.perkara_lain_rincian) : '')) : '',
      baris('Status perkara tambahan', esc(k.status_perkara_tambahan || '')),
      perkaraTambahan(1), perkaraTambahan(2),
      baris('Denda', esc([k.denda, k.subsider_pidana ? 'subsider ' + k.subsider_pidana : ''].filter(ada).join(' • '))),
      baris('Uang pengganti', esc([k.uang_pengganti, k.subsider_uang_pengganti ? 'subsider ' + k.subsider_uang_pengganti : ''].filter(ada).join(' • '))),
      baris('Remisi', esc([k.remisi_bulan ? k.remisi_bulan + ' bulan' : '', k.remisi_hari ? k.remisi_hari + ' hari' : ''].filter(Boolean).join(' '))),
      baris('Putusan', esc(k.no_putusan || '') + (k.tgl_putusan ? ' • ' + fmtTgl(k.tgl_putusan) : '')),
      baris('No laporan polisi', esc(k.no_laporan_polisi || '')),
      baris('Instansi penahan', esc(k.instansi_penahan || '')),
      baris('Surat eksekusi', esc(k.no_eksekusi || '') + (k.tgl_eksekusi ? ' • ' + fmtTgl(k.tgl_eksekusi) : '')),
      baris('No SK / Penetapan', esc(k.no_sk || '') + (k.tgl_sk ? ' • ' + fmtTgl(k.tgl_sk) : '')),
    ].join('');
    const program = k.keaktifan === 'aktif' ? [
      baris('Program', programLabel(k.jenis_program)),
      baris('Periode pembimbingan', fmtTgl(k.tgl_mulai) + ' s.d. ' + fmtTgl(k.tgl_akhir)),
      k.masa_pengawasan_bulan ? baris('Masa pengawasan', k.masa_pengawasan_bulan + ' bulan') : '',
      baris('PK', esc(k.pk_nama || '')),
      baris('Risiko', esc(k.asesmen_risiko || 'Belum dinilai')),
    ].join('') : '';
    const tahapan = [
      tahapanPidanaBaris.length ? baris('Tahapan pidana', tahapanPidanaBaris.map(([l, t]) => l + ': ' + fmtTgl(t)).join(' • ')) : '',
      baris('Tahap bimbingan', esc(k.tahap_bimbingan || '')),
      baris('Catatan', esc(k.catatan || '')),
    ].join('');
    // v2.24 — Ringkasan user friendly yang rapih (Fayhsa 20 Des
    // 2026): section kartu sejajar, ikon + aksen warna secukupnya
    // per section, spacing konsisten, HP satu kolom. Hanya
    // presentasi: data, label status turunan, dan hak akses sama;
    // Program/Periode tetap hanya Aktif Bimbingan, section tahap
    // yang tidak berlaku tidak dirender sama sekali.
    const seksiRingkas = (aksen, ikon, judul, isi) => isi
      ? `<section class="ringkas-seksi aksen-${aksen}"><div class="ringkas-kepala"><span class="ringkas-ikon" aria-hidden="true">${ico(ikon, 17)}</span><h3>${judul}</h3></div><div class="ringkas-isi">${isi}</div></section>` : '';
    const kolomRingkas = [
      seksiRingkas('navy', 'user', 'Identitas', identitas ? `<dl class="kv">${identitas}</dl>` : '<p class="muted small ringkas-hampa">Belum ada data identitas tercatat.</p>')
        + seksiRingkas('emas', 'shield', 'Penjamin', penjaminRingkas),
      seksiRingkas('violet', 'gavel', 'Perkara',
        (bisaBagianRegistrasi() && !k.arsip_pada ? `<div class="btn-row noprint ringkas-aksi-atas"><button class="ghost sm" onclick="openUbahPerkaraModal(${k.id})">Ubah Data Perkara</button></div>` : '')
        + (perkara ? `<dl class="kv">${perkara}</dl>` : '<p class="muted small ringkas-hampa">Belum ada data perkara tercatat.</p>')),
      seksiRingkas('hijau', 'clipboard', 'Program &amp; Pembimbingan', program ? `<dl class="kv">${program}</dl>` : '')
        + seksiRingkas('biru', 'clock', 'Tahapan Pidana', tahapan ? `<dl class="kv">${tahapan}</dl>` : ''),
    ].filter(Boolean);
    return `
    <div class="ringkasan-grid">${kolomRingkas.map(kolom => `<div class="ringkasan-kolom">${kolom}</div>`).join('')}</div>
    ${kedudukanSectionHTML(k)}
    ${riwayatAlihPkHTML(k)}
    ${penjaminSectionHTML(k)}
    ${tugasSectionHTML(k)}
    ${pelimpahanSectionHTML(k)}
    ${pengakhiranSectionHTML(k)}
    <div id="orientasiSection">${skeletonSection('panel')}</div>
    <div id="tahapSection">${skeletonSection('panel')}</div>
    <div id="alurTimelineSection">${skeletonSection('daftar')}</div>
    ${ks ? `<div class="divider"></div><h3>Pidana Kerja Sosial</h3>
      <div class="chart-wrap">${donutSVG([{ label: 'Selesai', value: ks.jam_selesai }, { label: 'Sisa', value: Math.max(ks.total_jam - ks.jam_selesai, 0) }], ks.total_jam, 'jam')}
      <div style="flex:1;min-width:220px"><p><b>${ks.jam_selesai}/${ks.total_jam} jam</b> • ${ksPct}% selesai • Status: ${esc(ks.status)}</p>
      <p class="muted small">Mitra: ${esc(ks.mitra_nama || '-')}</p>
      <div class="progress"><i style="width:${ksPct}%"></i></div>
      <div class="btn-row noprint" style="margin-top:10px"><label style="margin:0">Update jam selesai:</label><input id="ksJam" type="number" min="0" max="${ks.total_jam}" value="${ks.jam_selesai}" style="width:110px"><button class="primary sm" onclick="updateKs(${ks.id})">Simpan Progres</button></div></div></div>`
    : (k.program_kerja || []).length ? `<div class="divider"></div><h3>Program Kerja</h3>${k.program_kerja.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama_program)}</b><div class="meta">${esc([p.jenis, p.mitra_nama ? 'Mitra: ' + p.mitra_nama : '', p.status].filter(Boolean).join(' • '))}</div></div></div>`).join('')}` : ''}`;
  }
  if (CUR_TAB === 'litmas') return `
    <div class="card-head"><h3>Litmas — Penelitian Kemasyarakatan</h3></div>
    ${(k.litmas || []).length ? k.litmas.map(l => { const jl = jenisLitmasByKode(l.jenis_litmas); return `<div class="list-row litmas-row"><div class="grow litmas-isi"><div class="litmas-judul"><b>${esc(l.no_permintaan || 'Tanpa nomor')}</b> ${l.progres_litmas_label ? `<span class="badge ${l.progres_litmas_label === 'Alur Selesai' ? '' : 'info'}">${esc(l.progres_litmas_label)}</span>` : litmasStatusBadge(l.status_tampilan || l.status)} ${l.dianggap_selesai ? '<span class="badge slate" title="Litmas historis pasif dianggap sudah selesai — status di berkas tidak diubah">Litmas historis</span>' : ''} ${l.kelengkapan ? `<span class="badge ${l.kelengkapan === 'Lengkap' ? '' : 'danger'}">Kelengkapan: ${esc(l.kelengkapan)}</span>` : ''} ${l.sisa_hari_kerja !== undefined && l.sisa_hari_kerja !== null ? sisaHariKerjaBadge(l.sisa_hari_kerja) : ''}</div><div class="meta">${[l.jenis_litmas ? esc(jl ? jl.nama : l.jenis_litmas) : '', l.pemohon ? 'Pemohon: ' + esc(l.pemohon) : '', l.tgl_diterima ? 'Diterima ' + fmtTgl(l.tgl_diterima) : (l.tgl_permintaan ? 'Permintaan ' + fmtTgl(l.tgl_permintaan) : ''), l.deadline ? 'Tenggat ' + fmtTgl(l.deadline) + (l.progres_litmas_label === 'Alur Selesai' || l.dianggap_selesai ? '' : ' ' + urgencyBadge(l.deadline)) : ''].filter(Boolean).join(' • ')}</div>${l.pasal || l.ref_tindak_pidana ? `<div class="meta">Pasal: ${pasalRefHTML(l.ref_tindak_pidana, l.pasal ? 'Pasal ' + l.pasal : null)}${l.uu ? ' • ' + esc(l.uu) : ''}${l.perkara_utama ? ' • Perkara utama: ' + esc(l.perkara_utama) : ''}</div>` : ''}
      ${(l.no_surat_masuk || l.no_surat_permintaan || l.no_surat_pelimpahan) ? `<div class="meta">${[l.no_surat_masuk ? 'Surat masuk: ' + esc(l.no_surat_masuk) : '', l.no_surat_permintaan ? 'Surat permintaan: ' + esc(l.no_surat_permintaan) : '', l.no_surat_pelimpahan ? 'Surat pelimpahan: ' + esc(l.no_surat_pelimpahan) + (l.tgl_surat_pelimpahan ? ' (' + fmtTgl(l.tgl_surat_pelimpahan) + ')' : '') : '', l.tgl_registrasi ? 'Registrasi Litmas: ' + fmtTgl(l.tgl_registrasi) : ''].filter(Boolean).join(' • ')}</div>` : ''}${(l.jalur_kuhap || l.pasal54) ? `<div class="meta">${[l.jalur_kuhap ? 'Jalur KUHAP: ' + esc(l.jalur_kuhap) : '', l.pasal54 ? 'Pasal 54: ' + esc(l.pasal54) : ''].filter(Boolean).join(' • ')}</div>` : ''}${(l.penjamin_tertaut || l.penjamin_nama) ? `<div class="meta">Penjamin: ${esc((l.penjamin_tertaut && l.penjamin_tertaut.nama) || l.penjamin_nama)}${(l.penjamin_tertaut ? l.penjamin_tertaut.surat_pernyataan_kesanggupan : l.penjamin_pernyataan) ? ' • pernyataan penjamin diterima' : ''}</div>` : ''}${l.penilaian_mutu ? `<div class="meta">Penilaian mutu: ${esc(l.penilaian_mutu)}</div>` : ''}${l.rekomendasi ? `<div class="meta"><b>Rekomendasi:</b> ${esc(l.rekomendasi)}</div>` : ''}${l.terkirim_srikandi ? `<div class="meta">Terkirim Srikandi${l.tgl_kirim_srikandi ? ' (' + fmtTgl(l.tgl_kirim_srikandi) + ')' : ''}${l.finalisasi_status ? ' ' + finalisasiBadge(l.finalisasi_status) : ''}</div>` : ''}${l.terkirim_srikandi && l.finalisasi_status === 'SELESAI' && !l.registrasi_b1_id ? `<div style="margin-top:6px"><button class="gold sm noprint" onclick="openRegistrasiB1Modal(${l.finalisasi_id}, ${k.id})">Tambah Registrasi Klien Aktif →</button></div>` : ''}${l.registrasi_b1_id ? `<div class="meta">Sudah diregistrasi sebagai klien aktif — <a href="#" onclick="event.preventDefault(); show('registrasi',${l.registrasi_b1_id})">Registrasi #${l.registrasi_b1_id}</a></div>` : ''}${l.pelaksanaan ? `<div class="meta">Bukti pelaksanaan: foto ${l.pelaksanaan.foto ? '✓' : 'belum ada'} • surat tugas ${l.pelaksanaan.surat_srikandi ? '✓' : 'belum ada'}${l.pelaksanaan.laporan_draft ? ' • laporan draft ✓' : ''}</div>` : ''}${l.no_registrasi_litmas ? `<div class="meta">No. Reg Litmas: <b>${esc(l.no_registrasi_litmas)}</b></div>` : ''}${l.pengingat_terakhir ? `<div class="meta">${pengingatBadge(l.pengingat_terakhir)}</div>` : ''}</div><div class="btn-row litmas-aksi">${sprintButtonsHTML(l.id, l.sprint)}${bisaBagianRegistrasi() ? `<button class="ghost sm noprint" onclick="openLitmasRevisiModal(${l.id})">Ubah Data Litmas</button>` : ''}${bisaArsip() ? `<button class="ghost sm noprint" onclick="openArsipModal('litmas', ${l.id}, '${esc(l.no_permintaan || 'Litmas')}', 'profil')">Arsipkan</button>` : ''}</div></div>`; }).join('') : emptyState('📄', 'Belum ada Litmas', 'Litmas masuk lewat Registrasi.', '')}`;
  if (CUR_TAB === 'pendampingan') return pendampinganSectionHTML(k);
  if (CUR_TAB === 'jadwal') return `
    <div class="card-head"><h3>Jadwal Pembimbingan — Wajib Lapor / Kunjungan Rumah / Konseling</h3><div class="btn-row noprint">${k.boleh_kirim_pengingat_wajlap ? `<button class="gold sm" onclick="openPengingatWajlapModal(${k.id})">Kirim Pengingat Wajib Lapor</button>` : ''}<button class="primary sm" onclick="openJadwalModal(${k.id})">+ Tambah Jadwal</button></div></div>
    <p class="hint">Wajib Lapor bulanan terjadwal otomatis — berikutnya 1 bulan dari wajib lapor terakhir yang tercatat, atau berjangkar tanggal register/tanggal mulai bila belum ada yang tercatat; bila jatuh Sabtu, Minggu, libur nasional, atau cuti bersama, jadwal digeser ke hari kerja berikutnya. Catat hasilnya Hadir / Tidak Hadir pada tanggal jadwal itu, jangan membuat jadwal manual dobel.</p>
    ${(k.jadwal || []).length ? k.jadwal.map(j => `<div class="list-row"><div class="grow"><b>${esc(jenisJadwalLabel(j.jenis))}</b> — ${fmtTgl(j.tanggal)} ${j.turunan ? '<span class="badge gold">Turunan</span>' : ''}<div class="meta">${esc(j.keterangan || 'Tanpa keterangan')}</div></div>${j.status === 'Terjadwal' ? (j.turunan
      ? `<button class="primary sm noprint" onclick="catatHasilWajlap(${k.id}, '${j.tanggal}', 'Hadir', 'profil')">✓ Hadir</button><button class="ghost sm noprint" onclick="catatHasilWajlap(${k.id}, '${j.tanggal}', 'Tidak Hadir', 'profil')">Tidak Hadir</button>`
      : `<button class="primary sm noprint" onclick="setJadwal(${j.id},'Hadir')">✓ Hadir</button><button class="ghost sm noprint" onclick="setJadwal(${j.id},'Tidak Hadir')">Tidak Hadir</button>`) : `<span class="badge">${esc(j.status)}</span>`}</div>`).join('') : emptyState('🗓', 'Belum ada jadwal', 'Tambah jadwal Kunjungan Rumah, Konseling, Pendampingan, atau Sidang. Wajib Lapor bulanan muncul otomatis dari wajib lapor terakhir / tanggal register / tanggal mulai.', `<p><button class="primary sm" onclick="openJadwalModal(${k.id})">+ Tambah Jadwal</button></p>`)}
    <div class="divider"></div><div class="card-head"><h3>Pelanggaran &amp; Pengawasan</h3>${klienSedangDibimbingUI(k) ? `<button class="ghost sm noprint" onclick="openPelanggaranModal(${k.id})">+ Catat Pelanggaran</button>` : ''}</div>
    ${klienSedangDibimbingUI(k) ? '' : `<p class="hint">${PESAN_BELUM_TERDAFTAR_UI} Pengawasan, pencabutan, Bimker, izin, dan program pembimbingan belum bisa dilakukan untuk klien ini.</p>`}
    ${(k.pelanggaran || []).length ? k.pelanggaran.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.jenis)}</b> — ${fmtTgl(p.tanggal)}<div class="meta">${esc(p.keterangan || '')}</div><div class="meta">Tindak lanjut: ${esc(p.tindak_lanjut || '-')}</div></div></div>`).join('') : '<p class="muted small">Tidak ada pelanggaran tercatat.</p>'}
    ${(k.program_kerja || []).length ? `<div class="divider"></div><h3>Program Kerja / Bimbingan Kerja</h3>${k.program_kerja.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama_program)}</b><div class="meta">${esc(p.jenis || '-')} • Mitra: ${esc(p.mitra_nama || '-')} • ${esc(p.status)}</div></div></div>`).join('')}` : ''}`;
  if (CUR_TAB === 'dokumen') return `
    <div class="card-head"><h3>Dokumen Klien</h3><span class="chip">PDF / JPG / PNG • maks 10 MB</span></div>
    ${(k.dokumen || []).length ? k.dokumen.map(d => `<div class="list-row"><div class="grow"><b>${esc(d.jenis)}</b>${labelSuratDokumenHTML(d)}<div class="meta">${d.ukuran ? (d.ukuran / 1024).toFixed(0) + ' KB' : ''} • diunggah ${esc(d.uploaded_nama || '-')} • ${fmtTgl(d.created_at)}</div></div>${tombolPreviewHTML('/api/dokumen/' + d.id + '/download', 'Unduh', d.jenis || 'Dokumen')} <button class="danger sm noprint" onclick="askDelDok(${d.id},${k.id})">Hapus</button></div>`).join('') : emptyState('📁', 'Belum ada dokumen', 'Unggah surat permintaan Litmas, putusan pengadilan, KTP, atau surat penjamin.')}
    <form class="noprint" id="dokForm" enctype="multipart/form-data" style="margin-top:14px">
      <div class="form-grid"><div><label>Jenis dokumen</label><select name="jenis">${JENIS_DOKUMEN_UMUM.map(j => `<option>${esc(j)}</option>`).join('')}</select></div>
      <div><label>File (PDF/JPG/PNG, maks 10 MB)</label><input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png"></div></div>
      <p><button class="primary" type="submit">⬆ Upload Dokumen</button></p></form>`;
  return `<h3>Timeline / History Aktivitas</h3>
    <ul class="timeline">${(k.aktivitas || []).map(a => `<li><b>${esc(a.aksi)}</b> — ${esc(a.detail || '')}<br><small class="muted">${esc(a.created_at)} • oleh ${esc(a.user_nama || '-')}</small></li>`).join('') || '<li>Belum ada aktivitas.</li>'}</ul>`;
}
/* ---------- v1.3: Riwayat Kedudukan Hukum (living document) ---------- */
// v1.80+v2.19 — kedudukan episode Litmas / klien belum Aktif
// Bimbingan tidak dilabeli 'Aktif' (status tersimpan episode):
// Litmas = progres Litmas, pembimbingan belum/tidak aktif =
// Belum Aktif/Tidak Aktif dari server, Berjalan hanya layanan
// non-pembimbingan yang memang berjalan.
function labelStatusKedudukan(k, x) {
  const st = (x && (x.status_turunan || x.status)) || 'Aktif';
  // v1.80/v1.83 — episode Litmas (mis. Litmas PB): label progres
  // Litmas dari server (Pelaksanaan PK/Anev/Sidang TPP/…), TIDAK
  // PERNAH 'Aktif' — termasuk klien yang keaktifannya aktif dan
  // walau label server kosong (cadangan Pelaksanaan PK).
  if (x && String(x.jenis || '').startsWith('Litmas') && st === 'Aktif') {
    return x.status_label_turunan || 'Pelaksanaan PK';
  }
  if (st !== 'Aktif') return st;
  // v2.19 — label kedudukan pembimbingan dari server satu sumber
  // (status_label_turunan): Aktif hanya episode sah terdaftar
  // berjalan; ditolak Sidang TPP terkait = Tidak Aktif; belum
  // terdaftar pembimbingan = Belum Aktif. Berlaku semua
  // klien/episode/program/kategori/peran — tidak pernah
  // 'Berjalan' untuk pembimbingan yang belum/tidak aktif.
  if (x && x.status_label_turunan) return x.status_label_turunan;
  if (x && String(x.jenis || '').startsWith('Pembimbingan')) {
    if (x.is_aktif_baru) return 'Aktif';
    if (x.ditolak_turunan) return 'Tidak Aktif';
    return (k && k.keaktifan === 'aktif') ? 'Aktif' : 'Belum Aktif';
  }
  if (k && (k.keaktifan === 'aktif' || x.is_aktif_baru)) return 'Aktif';
  if (k && k.keaktifan) return 'Berjalan';
  return st;
}
function kedudukanSectionHTML(k) {
  const list = k.kedudukan || [];
  // v1.22 §2.5 — pengelompokan memakai TAHAP TURUNAN (bukan tersimpan).
  const byTahap = t => list.filter(x => (x.tahap_turunan || x.tahap || '') === t);
  const dasarHukumHTML = x => {
    if (x.dasar_hukum_nomor) {
      const dok = x.dasar_hukum_dokumen_id ? ` • ${tombolPreviewHTML('/api/dokumen/' + x.dasar_hukum_dokumen_id + '/download', 'Dokumen Penerimaan Klien', 'Dokumen Penerimaan Klien', 'linklike')}` : '';
      return `<div class="meta">Dasar hukum: <b>${esc(DASAR_HUKUM_JENIS_LABEL[x.dasar_hukum_jenis] || x.dasar_hukum_jenis || '-')}</b> — ${esc(x.dasar_hukum_nomor)}${x.dasar_hukum_tanggal ? ' (' + fmtTgl(x.dasar_hukum_tanggal) + ')' : ''}${x.dasar_hukum_penerbit ? ' • ' + esc(x.dasar_hukum_penerbit) : ''}${dok}${x.registrasi_terkait ? ` • <a href="#" onclick="event.preventDefault(); show('registrasi',${x.registrasi_terkait.id})">Registrasi #${x.registrasi_terkait.id}</a>` : ''}</div>`;
    }
    // Data lama (grandfather §2.4): tampilkan no. SK berkas klien sebagai teks.
    return k.no_sk ? `<div class="meta">Dasar hukum: SK ${esc(k.no_sk)}</div>` : '';
  };
  // v1.38 — baris kedudukan di HP: badge masuk baris judul (melipat
  // bersama judul) dan tombol di wadah aksi sendiri, supaya teks tidak
  // terjepit vertikal dan badge tidak menimpa tombol Tutup/Arsipkan.
  // v1.38 butir 1 — badge memakai status turunan: Berakhir bila
  // tgl_akhir sudah lewat atau fase akhir selesai sudah lewat
  // (tgl_akhir turunan dari server), bukan status tersimpan 'Aktif'.
  const rowHTML = x => `<div class="list-row kedudukan-row"><div class="grow kedudukan-isi"><div class="kedudukan-judul"><b>${esc(x.jenis || '-')} — ${esc(programLabel(x.program))}</b>
    <span class="badge ${labelStatusKedudukan(k, x) === 'Aktif' ? '' : 'slate'}">${esc(labelStatusKedudukan(k, x))}</span>
    ${x.is_aktif_baru ? '<span class="badge">Aktif Bimbingan</span>' : ''}</div>
    <div class="meta">${fmtTgl(x.tgl_mulai)} s.d. ${fmtTgl(x.tgl_akhir_turunan || x.tgl_akhir)} • PK: ${esc(x.pk_nama || '-')}</div>${x.tgl_akhir_turunan ? `<div class="meta">Fase akhir selesai — ${fmtTgl(x.tgl_akhir_turunan)}</div>` : ''}${(x.tgl_mulai_ditahan || x.tgl_sepertiga || x.tgl_setengah || x.tgl_duapertiga || x.tgl_ekspirasi) ? `<div class="meta">Tahapan pidana: ${[['Mulai Ditahan', x.tgl_mulai_ditahan], ['1/3 Masa Pidana', x.tgl_sepertiga], ['1/2 Masa Pidana', x.tgl_setengah], ['2/3 Masa Pidana', x.tgl_duapertiga], ['Ekspirasi (tanggal akhir)', x.tgl_ekspirasi]].filter(([, t]) => t).map(([l, t]) => l + ' ' + fmtTgl(t)).join(' • ')}</div>` : ''}${dasarHukumHTML(x)}${(() => { const du = (k.dokumen_usulan_per_kedudukan || []).find(d => String(d.kedudukan_id) === String(x.id)); return du ? `<div class="meta">Dokumen usulan: ${tombolPreviewHTML('/api/dokumen/' + du.id + '/download', esc(du.jenis || 'Dokumen Usulan'), du.jenis || 'Dokumen Usulan', 'linklike')}</div>` : ''; })()}</div>
    <div class="btn-row kedudukan-aksi noprint">
    ${bisaUbahAssignLayanan() && x.status === 'Aktif' && !x.legacy_json && !x.no_register_lama ? `<button class="ghost sm" onclick="openUbahAssignModal(${k.id}, ${x.id})">Ubah Assign Layanan</button>` : ''}
    ${bisaArsip() ? `<button class="ghost sm" onclick="openArsipModal('layanan', ${x.id}, '${esc((x.jenis || 'Layanan') + ' (' + programLabel(x.program) + ')')}', 'profil')">Arsipkan</button>` : ''}</div></div>`;
  return `<div class="divider"></div>
  <div class="card-head"><h3>Riwayat Kedudukan Hukum</h3>${bisaBagianRegistrasi() ? `<button class="primary sm noprint" onclick="openKedudukanModal(${k.id}, '${esc(k.nama)}')">Catat Riwayat Kedudukan</button>` : ''}</div>
  ${k.residivis_ganda ? `<p class="notice"><b>Pernah berakhir lalu aktif lagi</b> — riwayat Selesai dan Aktif tampil keduanya.</p>` : ''}
  ${list.length ? ['PRA_AJUDIKASI', 'AJUDIKASI', 'PASCA_AJUDIKASI'].map(t => byTahap(t).length ? `<div class="section-label">${TAHAP_LABEL[t]}</div>${byTahap(t).map(rowHTML).join('')}` : '').join('') : '<p class="muted small">Belum ada riwayat kedudukan hukum.</p>'}`;
}
/* ---------- v1.34: Ubah Assign Layanan (Bagian Registrasi) ---------- */
// Membetulkan assign yang terlanjur salah (mis. Pembimbingan padahal
// seharusnya Litmas PB) selama alur belum berjalan. Sesudah PK
// ditunjuk / surat tugas terbit server menolak dengan pesan jelas dan
// mengarahkan assign layanan baru — riwayat lama tidak diutak-atik.
let UBAH_ASSIGN = null;
async function openUbahAssignModal(kid, kedId) {
  if (!bisaUbahAssignLayanan()) { toast('Ubah assign layanan hanya untuk Bagian Registrasi.', 'err'); return; }
  const sumber = [
    (CUR_KLIEN && CUR_KLIEN.kedudukan) || [],
    (REG_CUR && REG_CUR.klien && REG_CUR.klien.kedudukan) || [],
    (REGW && REGW.layanan) || [],
  ];
  let ked = null;
  for (const list of sumber) { ked = list.find(x => String(x.id) === String(kedId)); if (ked) break; }
  let namaKlien = (CUR_KLIEN && CUR_KLIEN.id === kid && CUR_KLIEN.nama)
    || (REGW && REGW.klien && REGW.klien.nama)
    || (REG_CUR && REG_CUR.klien && REG_CUR.klien.nama) || '';
  if (!ked) {
    try {
      const k = await api('/api/klien/' + kid);
      ked = (k.kedudukan || []).find(x => String(x.id) === String(kedId)) || null;
      namaKlien = namaKlien || k.nama || '';
    } catch (e) { toast(e.message, 'err'); return; }
  }
  if (!ked) { toast('Assign layanan tidak ditemukan.', 'err'); return; }
  // v1.68 — prefill field perkara Ubah Assign dari data klien tersimpan.
  let klienPerkara = (CUR_KLIEN && Number(CUR_KLIEN.id) === Number(kid)) ? CUR_KLIEN
    : (REGW && REGW.klien && Number(REGW.klien.id) === Number(kid)) ? REGW.klien : null;
  if (!klienPerkara) { try { klienPerkara = await api('/api/klien/' + kid); } catch (e) { klienPerkara = {}; } }
  const tahapAwal = LAYANAN_PER_TAHAP[ked.tahap_turunan || ked.tahap] ? (ked.tahap_turunan || ked.tahap) : 'PASCA_AJUDIKASI';
  let jenisAwal = (LAYANAN_PER_TAHAP[tahapAwal] || []).includes(ked.jenis) ? ked.jenis
    : (ked.jenis === 'Pembimbingan' && ['PB', 'CB', 'CMB', 'ASIMILASI'].includes(ked.program) ? 'Pembimbingan ' + (ked.program === 'ASIMILASI' ? 'Asimilasi' : ked.program) : '');
  if (!jenisAwal) {
    for (const t of Object.keys(LAYANAN_PER_TAHAP)) if (LAYANAN_PER_TAHAP[t].includes(ked.jenis)) { jenisAwal = ked.jenis; break; }
  }
  UBAH_ASSIGN = {
    kid, kedId, namaKlien,
    labelLama: `${ked.jenis || 'Layanan'}${ked.program ? ' — ' + programLabel(ked.program) : ''}`,
    form: {
      tahap: tahapAwal,
      jenis: jenisAwal || (LAYANAN_PER_TAHAP[tahapAwal] || [])[0] || '',
      program: ked.program || '',
      jenisLitmas: '',
      tglMulai: ked.tgl_mulai || '',
      noPermintaan: '', pemohon: '', perkara: perkaraDariKlien(klienPerkara), tglDitahan: ked.tgl_mulai_ditahan || '', tglSepertiga: ked.tgl_sepertiga || '', tglSetengah: ked.tgl_setengah || '', tglDuapertiga: ked.tgl_duapertiga || '', tglEkspirasi: ked.tgl_ekspirasi || '', sprintUrl: '', jam: '', alasan: '',
    },
  };
  ubahAssignRender();
}
function ubahAssignProgram() {
  const f = UBAH_ASSIGN.form;
  if (f.jenis === 'Litmas Sidang/Pengadilan') {
    const kat = (CUR_KLIEN && CUR_KLIEN.kategori) || (REGW && REGW.klien && REGW.klien.kategori) || '';
    return kat === 'Anak' ? 'SIDANG' : 'PERADILAN_DEWASA';
  }
  return LAYANAN_PROGRAM[f.jenis] || '';
}
function ubahAssignBacaForm() {
  if (!UBAH_ASSIGN) return;
  const f = UBAH_ASSIGN.form;
  const v = id => { const el = document.getElementById(id); return el ? el.value : undefined; };
  if (v('uAssignProgram') !== undefined) f.program = v('uAssignProgram');
  if (v('uAssignJenisLitmas') !== undefined) f.jenisLitmas = v('uAssignJenisLitmas');
  if (v('uAssignMulai') !== undefined) f.tglMulai = v('uAssignMulai');
  if (v('uAssignNoPermintaan') !== undefined) f.noPermintaan = v('uAssignNoPermintaan');
  if (v('uAssignPemohon') !== undefined) f.pemohon = v('uAssignPemohon');
  if (v('uAssignTglDitahan') !== undefined) f.tglDitahan = v('uAssignTglDitahan');
  if (v('uAssignTglSepertiga') !== undefined) f.tglSepertiga = v('uAssignTglSepertiga');
  if (v('uAssignTglSetengah') !== undefined) f.tglSetengah = v('uAssignTglSetengah');
  if (v('uAssignTglDuapertiga') !== undefined) f.tglDuapertiga = v('uAssignTglDuapertiga');
  if (v('uAssignTglEkspirasi') !== undefined) f.tglEkspirasi = v('uAssignTglEkspirasi');
  if (v('uAssignJam') !== undefined) f.jam = v('uAssignJam');
  if (v('uAssignMitra') !== undefined) f.mitraId = v('uAssignMitra');
  f.perkara = perkaraLayananBody('uAssign', f.perkara || {});
  if (v('uAssignJenisPengawasan') !== undefined) f.jenisPengawasan = v('uAssignJenisPengawasan');
  if (v('uAssignSkAfterCare') !== undefined) f.skAfterCare = v('uAssignSkAfterCare');
  if (v('uAssignAkhirAfterCare') !== undefined) f.akhirAfterCare = v('uAssignAkhirAfterCare');
  if (v('uAssignAlasan') !== undefined) f.alasan = v('uAssignAlasan');
}
function ubahAssignProgramFieldHTML() {
  const f = UBAH_ASSIGN.form;
  const jenis = f.jenis;
  if (LITMAS_SPESIFIK.has(jenis)) {
    return `<p class="hint">Jenis Litmas: <b>${esc(jenis)}</b> — tenggat dihitung otomatis. Penunjukan PK di langkah Assign Layanan menerbitkan surat perintah dan pengingat.</p>`;
  }
  if (jenis.startsWith('Litmas')) {
    const guess = { 'Litmas Diversi': 'DIVERSI', 'Litmas Peradilan Anak': 'SIDANG', 'Litmas Anak <12 thn': 'ANAK_DIBAWAH_12', 'Litmas Sidang/Pengadilan': 'SIDANG' }[jenis] || '';
    const kat = (CUR_KLIEN && CUR_KLIEN.kategori) || (REGW && REGW.klien && REGW.klien.kategori) || '';
    return `<label>Jenis Litmas <span class="req">*</span></label><select id="uAssignJenisLitmas">${litmasJenisOptions(f.jenisLitmas || guess, kat)}</select>`;
  }
  const prog = LAYANAN_PROGRAM[jenis] || '';
  return `<p class="hint">Program: <b>${esc(programLabel(prog) || prog || '-')}</b></p>`;
}
function ubahAssignRender() {
  const u = UBAH_ASSIGN, f = u.form;
  const jenisList = layananPerTahapTersedia()[f.tahap] || [];
  openModal('Ubah Assign Layanan' + (u.namaKlien ? ' — ' + u.namaKlien : ''),
    `<p class="muted small" style="margin-top:0">Assign saat ini: <b>${esc(u.labelLama)}</b>. Perubahan hanya bisa dilakukan selama PK belum ditunjuk dan surat tugas belum terbit; sesudah itu assign layanan baru. Semua perubahan tercatat.</p>
    <div class="form-grid">
      <div><label>Tahap <span class="req">*</span></label><select id="uAssignTahap" onchange="ubahAssignGantiTahap(this.value)">${Object.entries(TAHAP_LABEL).map(([v, l]) => `<option value="${v}" ${f.tahap === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label>Jenis layanan <span class="req">*</span></label><select id="uAssignJenis" onchange="ubahAssignGantiJenis(this.value)">${jenisList.map(j => `<option ${f.jenis === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}</select></div>
    </div>
    <div id="uAssignProgramWrap">${ubahAssignProgramFieldHTML()}</div>
    <div class="form-grid">
      <div><label>Tanggal mulai <span class="req">*</span></label><input id="uAssignMulai" type="date" value="${esc(f.tglMulai || '')}"></div>
      <div><label>Nomor Permintaan Litmas</label><input id="uAssignNoPermintaan" placeholder="cth: 426/Lit.PB/08/XII/2026" value="${esc(f.noPermintaan || '')}"></div>
      <div><label>Pemohon ${(f.jenis || '').startsWith('Litmas') ? '<span class="req">*</span>' : ''}</label><input id="uAssignPemohon" placeholder="cth: Lapas / Pengadilan pemohon" value="${esc(f.pemohon || '')}" list="dl-upt-aph"></div>
    <div><label>Mulai Ditahan</label><input id="uAssignTglDitahan" type="date" value="${esc(f.tglDitahan || '')}"></div>
      <div><label>1/3 Masa Pidana</label><input id="uAssignTglSepertiga" type="date" value="${esc(f.tglSepertiga || '')}"></div>
      <div><label>1/2 Masa Pidana</label><input id="uAssignTglSetengah" type="date" value="${esc(f.tglSetengah || '')}"></div>
      <div><label>2/3 Masa Pidana (manual dari surat Lapas)</label><input id="uAssignTglDuapertiga" type="date" value="${esc(f.tglDuapertiga || '')}"></div>
      <div><label>Ekspirasi (tanggal akhir)</label><input id="uAssignTglEkspirasi" type="date" value="${esc(f.tglEkspirasi || '')}"></div>
      ${ubahAssignProgram() === 'KERJA_SOSIAL' ? `<div><label>Total jam kerja sosial (8–240) <span class="req">*</span></label><input id="uAssignJam" type="number" min="8" max="240" placeholder="cth: 120" value="${esc(f.jam || '')}"></div><div><label>Mitra kerja sosial</label><select id="uAssignMitra">${opt(REFS.mitra, f.mitraId || '')}</select></div>` : ''}
      ${ubahAssignProgram() === 'PENGAWASAN' ? `<div><label>Jenis pengawasan <span class="req">*</span></label><select id="uAssignJenisPengawasan">${['Berkala', 'Insidentil', 'Berbasis Risiko', 'Terpadu'].map(j => `<option ${f.jenisPengawasan === j ? 'selected' : ''}>${j}</option>`).join('')}</select></div>` : ''}
      ${ubahAssignProgram() === 'AFTER_CARE' ? `<div><label>No. SK Kepala Bapas <span class="req">*</span></label><input id="uAssignSkAfterCare" placeholder="cth: SK-002/2027" value="${esc(f.skAfterCare || '')}"></div><div><label>Tanggal akhir After Care (maks 6 bulan) <span class="req">*</span></label><input id="uAssignAkhirAfterCare" type="date" value="${esc(f.akhirAfterCare || '')}"></div>` : ''}
    </div>
    <div class="section-label">3. Perkara &amp; Program</div>
    <p class="muted small">Jenis program: <b>${esc(programLabel(ubahAssignProgram()) || ubahAssignProgram() || '-')}</b> <span class="muted">(otomatis dari jenis layanan)</span></p>
    ${perkaraLayananHTML('uAssign', f.perkara || {}, 'ubah')}
    <label>Alasan perubahan</label>
    <textarea id="uAssignAlasan" rows="2" placeholder="cth: terlanjur assign Pembimbingan, seharusnya Litmas PB">${esc(f.alasan || '')}</textarea>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="submitUbahAssign()">Simpan Perubahan</button>`);
}
function ubahAssignGantiTahap(tahap) {
  ubahAssignBacaForm();
  UBAH_ASSIGN.form.tahap = tahap;
  UBAH_ASSIGN.form.jenis = (layananPerTahapTersedia()[tahap] || [])[0] || '';
  UBAH_ASSIGN.form.program = '';
  UBAH_ASSIGN.form.jenisLitmas = '';
  ubahAssignRender();
}
function ubahAssignGantiJenis(jenis) {
  ubahAssignBacaForm();
  UBAH_ASSIGN.form.jenis = jenis;
  UBAH_ASSIGN.form.program = '';
  UBAH_ASSIGN.form.jenisLitmas = '';
  ubahAssignRender();
}
async function submitUbahAssign() {
  if (!UBAH_ASSIGN) return;
  ubahAssignBacaForm();
  const u = UBAH_ASSIGN, f = u.form;
  const program = ubahAssignProgram();
  const body = {
    jenis_layanan: f.jenis,
    program: undefined,
    jenis_litmas: f.jenisLitmas || undefined,
    tgl_mulai: f.tglMulai || undefined,
    no_permintaan: f.noPermintaan || undefined,
    pemohon: f.pemohon || undefined,
    tgl_mulai_ditahan: f.tglDitahan || null, tgl_sepertiga: f.tglSepertiga || null, tgl_setengah: f.tglSetengah || null, tgl_duapertiga: f.tglDuapertiga || null, tgl_ekspirasi: f.tglEkspirasi || null,
    alasan: f.alasan || undefined,
    ...(f.perkara || {}),
  };
  if (program === 'KERJA_SOSIAL' && f.mitraId) body.mitra_id = f.mitraId;
  if (program === 'KERJA_SOSIAL') {
    body.total_jam_kerja_sosial = f.jam ? Number(f.jam) : undefined;
    if (!body.total_jam_kerja_sosial || body.total_jam_kerja_sosial < 8 || body.total_jam_kerja_sosial > 240) {
      toast('Pidana Kerja Sosial: total jam 8–240 jam.', 'err'); return;
    }
  }
  if (program === 'PENGAWASAN') body.jenis_pengawasan = f.jenisPengawasan || 'Berkala';
  if (program === 'AFTER_CARE') {
    body.no_sk_kepala = f.skAfterCare || null;
    body.tgl_akhir_after_care = f.akhirAfterCare || null;
    if (!body.no_sk_kepala || !body.tgl_akhir_after_care) { toast('After Care wajib No. SK Kepala Bapas dan tanggal akhir (maks 6 bulan).', 'err'); return; }
  }
  try {
    const d = await api('/api/klien/' + u.kid + '/layanan/' + u.kedId, { method: 'PUT', body: JSON.stringify(body) });
    closeModal();
    UBAH_ASSIGN = null;
    toast('Assign layanan diubah menjadi ' + d.jenis_layanan + (d.deadline ? ' — tenggat Litmas ' + fmtTgl(d.deadline) : '') + '.');
    if (CUR_VIEW === 'profil' && CUR_KLIEN && CUR_KLIEN.id === u.kid) await profil(u.kid);
    else if (CUR_VIEW === 'registrasi' && REG_CUR) await renderRegistrasiDetail($('#appView'), REG_CUR.id);
    else if (CUR_VIEW === 'registrasi-wizard' && REGW && REGW.klienId === u.kid) {
      REGW.layananTerakhir = { jenis_layanan: d.jenis_layanan, program: d.program, tahap: d.tahap, kedudukan_id: d.kedudukan_id, litmas_id: d.litmas_id || null, jadwal_id: d.jadwal_id || null, deadline: d.deadline || null };
      await regWizLoadKedudukan();
      refreshRegWizard();
    }
  } catch (e) { toast(e.message, 'err'); }
}
function openKedudukanModal(kid, klienNama) {
  openModal('Catat Riwayat Kedudukan' + (klienNama ? ' — ' + klienNama : ''),
    `<form id="kedForm" onsubmit="event.preventDefault(); submitKedudukan(${kid})">
      <p class="muted small" style="margin-top:0">Khusus riwayat yang <b>sudah selesai</b> atau koreksi data lama. Layanan yang masih berjalan (termasuk Litmas) di-assign lewat wizard Registrasi, langkah Assign Layanan.</p>
      <label>Jenis riwayat <span class="req">*</span></label>
      <select id="mKedJenis"><option>Pembimbingan</option><option>Diversi</option><option>Pengawasan</option><option>Pidana Kerja Sosial</option><option>After Care</option><option>Pendampingan</option></select>
      <label>Program</label><select id="mKedProgram">${Object.keys(PROGRAM_LABEL).map(p => `<option value="${p}">${programLabel(p)}</option>`).join('')}</select>
      <div class="form-grid">
        <div><label>Tanggal mulai <span class="req">*</span></label><input id="mKedMulai" type="date" required></div>
        <div><label>Tanggal akhir <span class="req">*</span></label><input id="mKedAkhir" type="date" required></div>
      </div>
      <label>PK penanggung jawab</label><select id="mKedPk">${opt(PKLIST)}</select>
      <label>Alasan pencatatan riwayat/koreksi <span class="req">*</span></label>
      <textarea id="mKedAlasan" rows="2" placeholder="cth: riwayat lama dari berkas, belum tercatat" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('kedForm').requestSubmit()">Simpan Riwayat</button>`);
}
async function submitKedudukan(kid) {
  const body = {
    jenis: $('#mKedJenis').value, program: $('#mKedProgram').value, status: 'Selesai',
    tgl_mulai: $('#mKedMulai').value || null, tgl_akhir: $('#mKedAkhir').value || null,
    pk_id: $('#mKedPk').value || null, alasan_riwayat: $('#mKedAlasan').value.trim(),
  };
  if (!body.tgl_mulai || !body.tgl_akhir || !body.alasan_riwayat) { toast('Tanggal mulai, tanggal akhir, dan alasan riwayat wajib diisi.', 'err'); return; }
  try {
    await api('/api/klien/' + kid + '/kedudukan', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Riwayat kedudukan tercatat.');
    if (CUR_VIEW === 'profil' && CUR_KLIEN && CUR_KLIEN.id === kid) await profil(kid);
    else if (CUR_VIEW === 'klien') loadKlien();
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- v1.22: Jembatan Pengiriman Srikandi → Registrasi Klien Aktif (B1) ---------- */
// Dibuka dari Profil Klien 360 (Litmas terkirim) atau kartu Pengiriman Srikandi (SELESAI).
// Membuat registrasi B1 dengan finalisasi_id terisi otomatis; dasar hukum
// diketuk manual dari Dokumen Penerimaan Klien (Q2 — tanpa ekstraksi PDF).
// TANPA label/penghitung peralihan (Q1): ini tombol aksi, bukan label status.
function openRegistrasiB1Modal(finalisasiId, klienId) {
  const penerbitOpts = opsiNamaRef(REFS.penerbit_dasar_hukum, '', '— pilih penerbit —'); // v1.68
  const docs = (CUR_KLIEN && CUR_KLIEN.dokumen) || [];
  const dokOpts = docs.map(d => `<option value="${d.id}">${esc(d.jenis || ('Dokumen #' + d.id))} — ${fmtTgl(d.created_at)}</option>`).join(''); // v1.84 tanpa nama file mentah
  openModal('Lanjutkan ke Registrasi Klien Aktif',
    `<form id="b1Form" onsubmit="event.preventDefault(); submitRegistrasiB1(${finalisasiId}, ${klienId || 'null'})">
      <p class="muted small" style="margin-top:0">Dari Pengiriman Srikandi <b>#${finalisasiId}</b> — registrasi klien aktif (B1) ini tertaut balik ke Litmas + sidang + laporan asalnya. Satu pengiriman Srikandi hanya boleh melahirkan satu registrasi klien aktif.</p>
      <div class="form-grid">
        <div><label>Jenis masuk <span class="req">*</span></label><select id="mB1JenisMasuk"><option value="SK_PB">SK PB (reintegrasi)</option><option value="PENYERAHAN_PUTUSAN">Penyerahan Putusan</option></select></div>
        <div><label>Pemohon</label><input id="mB1Pemohon" placeholder="cth: Lapas Kelas I Cipinang"></div>
      </div>
      <div class="section-label">Dasar hukum (wajib — disalin dari Dokumen Penerimaan Klien)</div>
      <div class="form-grid">
        <div><label>Jenis dasar hukum <span class="req">*</span></label><select id="mB1DhJenis">${DASAR_HUKUM_JENIS.map(j => `<option value="${j}">${DASAR_HUKUM_JENIS_LABEL[j]}</option>`).join('')}</select></div>
        <div><label>Nomor SK / penetapan / putusan <span class="req">*</span></label><input id="mB1DhNomor" placeholder="cth: PAS-1234.PK.05.09 Tahun 2026" required></div>
        <div><label>Tanggal dokumen <span class="req">*</span></label><input id="mB1DhTanggal" type="date" required></div>
        <div><label>Penerbit <span class="req">*</span></label><select id="mB1DhPenerbit">${penerbitOpts}</select></div>
        <div class="full"><label>Dokumen Penerimaan Klien (opsional — upload dulu lewat tab Dokumen bila belum ada)</label><select id="mB1DhDokumen"><option value="">— hanya nomor yang dicatat —</option>${dokOpts}</select></div>
      </div>
      <p class="hint">Nomor dari Dokumen Penerimaan Klien; tahap Pasca-Ajudikasi otomatis.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('b1Form').requestSubmit()">Tambah Registrasi Klien Aktif</button>`);
}
async function submitRegistrasiB1(finalisasiId, klienId) {
  const body = {
    jenis_masuk: $('#mB1JenisMasuk').value,
    finalisasi_id: finalisasiId,
    pemohon: $('#mB1Pemohon').value.trim() || null,
    dasar_hukum_jenis: $('#mB1DhJenis').value,
    dasar_hukum_nomor: $('#mB1DhNomor').value.trim(),
    dasar_hukum_tanggal: $('#mB1DhTanggal').value || null,
    dasar_hukum_penerbit: $('#mB1DhPenerbit').value,
    dasar_hukum_dokumen_id: $('#mB1DhDokumen').value ? Number($('#mB1DhDokumen').value) : null,
  };
  if (!body.dasar_hukum_nomor || !body.dasar_hukum_tanggal || !body.dasar_hukum_penerbit) { toast('Jenis, nomor, tanggal, dan penerbit dasar hukum wajib diisi.', 'err'); return; }
  try {
    const r = await api('/api/registrasi', { method: 'POST', body: JSON.stringify(body) });
    if (!r || !r.id) throw new Error('Server tidak mengembalikan id registrasi.');
    if (klienId) { try { await api('/api/registrasi/' + r.id, { method: 'PUT', body: JSON.stringify({ klien_id: klienId }) }); } catch (e) { /* klien diikat nanti di wizard */ } }
    closeModal(); toast('Registrasi klien aktif #' + r.id + ' dibuat dari Pengiriman Srikandi #' + finalisasiId + '.');
    show('registrasi', r.id);
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- v1.3 SE 208: Pelimpahan Pembimbingan ---------- */
const PELIMPAHAN_JENIS = [
  { kode: 'PERMOHONAN_KLIEN', label: 'Atas Permohonan Klien' },
  { kode: 'PEMINDAHAN', label: 'Pemindahan Tahanan/Narapidana' },
  { kode: 'SK_INTEGRASI', label: 'Pelaksanaan SK Integrasi' },
];
function pelimpahanSectionHTML(k) {
  // v1.75 — seksi pembimbingan hanya untuk klien Aktif Bimbingan;
  // klien masih Litmas/belum aktif (dan Berakhir) tidak ditampilkan.
  if (!klienSedangDibimbingUI(k)) return '';
  const list = k.pelimpahan || [];
  const daysSince = d => { if (!d) return null; return Math.floor((new Date(new Date().toDateString()) - new Date(d + 'T00:00:00')) / 86400000); };
  const rowHTML = p => {
    const ds = daysSince(p.tgl_surat_pelimpahan);
    const butuhPanggil = p.butuh_pemanggilan || (ds !== null && ds > 7 && p.status !== 'Diterima' && p.status !== 'Ditolak');
    const lewatLapor = p.lewat_batas_lapor || (ds !== null && ds > 30 && p.status !== 'Diterima' && p.status !== 'Ditolak');
    return `<div class="list-row"><div class="grow"><b>${esc(p.bapas_asal || INST.nama_singkat)} → ${esc(p.bapas_tujuan || '-')}</b> <span class="badge ${p.status === 'Diterima' ? '' : p.status === 'Ditolak' ? 'danger' : 'warn'}">${esc(p.status || 'Diajukan')}</span>
    <div class="meta">Jenis: ${esc((PELIMPAHAN_JENIS.find(j => j.kode === p.jenis) || {}).label || p.jenis || '-')} • Surat pelimpahan ${fmtTgl(p.tgl_surat_pelimpahan)} • Surat penghadapan ${fmtTgl(p.tgl_surat_penghadapan)} • Batas lapor diri 30 hari${p.tgl_batas_lapor ? ' (s.d. ' + fmtTgl(p.tgl_batas_lapor) + ')' : ''}${p.tgl_konfirmasi ? ' • Konfirmasi diterima ' + fmtTgl(p.tgl_konfirmasi) : ''}</div>
    ${p.penolakan_tertulis ? `<div class="meta">Penolakan tertulis: ${esc(p.penolakan_tertulis)}</div>` : ''}
    ${butuhPanggil ? `<div class="alert" style="margin:8px 0 0">Belum menghadap &gt;7 hari sejak surat pelimpahan — Bapas tujuan perlu mengirim surat pemanggilan (tembusan Bapas asal).</div>` : ''}
    ${lewatLapor ? `<div class="alert" style="margin:8px 0 0">Tidak melapor &gt;30 hari — beri tahu Bapas asal / dapat diusulkan pencabutan.</div>` : ''}</div>
    <button class="ghost sm noprint" onclick="openPelimpahanStatusModal(${k.id}, ${p.id})">Ubah Status</button></div>`;
  };
  return `<div class="divider"></div>
  <div class="card-head"><h3>Pelimpahan Pembimbingan</h3><button class="primary sm noprint" onclick="openPelimpahanModal(${k.id})">+ Ajukan Pelimpahan</button></div>
  ${list.length ? list.map(rowHTML).join('') : '<p class="muted small">Belum ada pelimpahan.</p>'}`;
}
async function openPelimpahanModal(kid) {
  const k = CUR_KLIEN;
  const today = new Date().toISOString().slice(0, 10);
  let sidangOpts = '';
  try { const d = await api('/api/sidang?limit=20'); sidangOpts = pagedRows(d).rows.map(s => `<option value="${s.id}">${esc(s.no_sidang || ('Sidang #' + s.id))} — ${fmtTgl(s.tanggal)}</option>`).join(''); }
  catch (e) { sidangOpts = ''; }
  openModal('Ajukan Pelimpahan Pembimbingan',
    `<form id="pelimpForm" onsubmit="event.preventDefault(); submitPelimpahan(${kid})">
      <label>Bapas tujuan <span class="req">*</span></label><input id="mPelimpTujuan" placeholder="cth: Bapas Kelas I Bandung" required>
      <label>Jenis pelimpahan <span class="req">*</span></label><select id="mPelimpJenis" onchange="document.getElementById('wrapPelimpLitmas').classList.toggle('hidden', this.value !== 'PERMOHONAN_KLIEN')">${PELIMPAHAN_JENIS.map(j => `<option value="${j.kode}">${j.label}</option>`).join('')}</select>
      <div id="wrapPelimpLitmas" class="hidden">
        <div class="notice">Pelimpahan atas permohonan klien wajib disertai Litmas + Sidang TPP terkait.</div>
        <label>Litmas terkait <span class="req">*</span></label><select id="mPelimpLitmas"><option value="">— Pilih Litmas —</option>${(k.litmas || []).map(l => `<option value="${l.id}">${esc(l.no_permintaan || ('Litmas #' + l.id))} — ${esc(l.jenis_litmas || '')}</option>`).join('')}</select>
        <label>Sidang TPP terkait <span class="req">*</span></label><select id="mPelimpSidang"><option value="">— Pilih Sidang TPP —</option>${sidangOpts}</select>
      </div>
      <div class="form-grid">
        <div><label>Tgl surat pelimpahan <span class="req">*</span></label><input id="mPelimpTglSurat" type="date" value="${today}" required></div>
        <div><label>Tgl surat penghadapan</label><input id="mPelimpTglHadap" type="date" value="${today}"></div>
      </div>
      <p class="hint">Batas lapor diri ke Bapas tujuan: maks 30 hari sejak surat penghadapan diterima.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelimpForm').requestSubmit()">Ajukan Pelimpahan</button>`);
}
async function submitPelimpahan(kid) {
  const jenis = $('#mPelimpJenis').value;
  const body = {
    bapas_tujuan: $('#mPelimpTujuan').value.trim(), jenis,
    tgl_surat_pelimpahan: $('#mPelimpTglSurat').value || null, tgl_surat_penghadapan: $('#mPelimpTglHadap').value || null,
    litmas_id: null, sidang_id: null, sidang_tpp_id: null,
  };
  if (!body.bapas_tujuan || !body.tgl_surat_pelimpahan) { toast('Bapas tujuan dan tanggal surat pelimpahan wajib diisi.', 'err'); return; }
  if (jenis === 'PERMOHONAN_KLIEN') {
    body.litmas_id = $('#mPelimpLitmas').value ? Number($('#mPelimpLitmas').value) : null;
    body.sidang_tpp_id = $('#mPelimpSidang').value ? Number($('#mPelimpSidang').value) : null;
    body.sidang_id = body.sidang_tpp_id;
    if (!body.litmas_id || !body.sidang_tpp_id) { toast('Pelimpahan atas permohonan klien wajib memilih Litmas dan Sidang TPP terkait.', 'err'); return; }
  }
  try {
    await api('/api/klien/' + kid + '/pelimpahan', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Pelimpahan diajukan.');
    if (CUR_VIEW !== 'profil') return; // v1.20.3
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
function openPelimpahanStatusModal(kid, pelId) {
  const p = (CUR_KLIEN.pelimpahan || []).find(x => x.id === pelId);
  if (!p) { toast('Pelimpahan tidak ditemukan.', 'err'); return; }
  const today = new Date().toISOString().slice(0, 10);
  openModal('Ubah Status Pelimpahan — ' + (p.bapas_tujuan || ''),
    `<form id="pelimpStatusForm" onsubmit="event.preventDefault(); submitPelimpahanStatus(${kid}, ${pelId})">
      <p class="muted small">${esc(p.bapas_asal || '')} → <b>${esc(p.bapas_tujuan || '-')}</b> • Surat ${fmtTgl(p.tgl_surat_pelimpahan)}</p>
      <label>Status <span class="req">*</span></label><select id="mPelimpStatus" onchange="document.getElementById('wrapPelimpTolak').classList.toggle('hidden', this.value !== 'Ditolak'); document.getElementById('wrapPelimpTerima').classList.toggle('hidden', this.value !== 'Diterima')">${['Diajukan', 'Diterima', 'Ditolak'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <div id="wrapPelimpTolak" class="${p.status === 'Ditolak' ? '' : 'hidden'}"><label>Penolakan tertulis <span class="req">*</span></label><textarea id="mPelimpTolak" rows="2" placeholder="Alasan penolakan tertulis…">${esc(p.penolakan_tertulis || '')}</textarea></div>
      <div id="wrapPelimpTerima" class="${p.status === 'Diterima' ? '' : 'hidden'}"><label>Tanggal konfirmasi diterima</label><input id="mPelimpKonfirmasi" type="date" value="${esc(p.tgl_konfirmasi || today)}"><p class="hint">Konfirmasi penerimaan Bapas tujuan (maks 30 hari) — setelah itu pengakhiran dilakukan di Bapas asal.</p></div>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelimpStatusForm').requestSubmit()">Simpan Status</button>`);
}
async function submitPelimpahanStatus(kid, pelId) {
  const status = $('#mPelimpStatus').value;
  const body = { status };
  if (status === 'Ditolak') {
    body.penolakan_tertulis = $('#mPelimpTolak').value.trim();
    if (!body.penolakan_tertulis) { toast('Penolakan wajib disertai penolakan tertulis.', 'err'); return; }
  }
  if (status === 'Diterima') { body.tgl_konfirmasi = $('#mPelimpKonfirmasi').value || null; body.konfirmasi_diterima = 1; }
  try {
    await api('/api/pelimpahan/' + pelId, { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Status pelimpahan diperbarui.');
    if (CUR_VIEW !== 'profil') return; // v1.20.3
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- v1.3 SE 208: Pengakhiran Pembimbingan ---------- */
// v1.70 — tanggal pengingat H-7 dari helper bersama tanggalPengingatH7
// (dimajukan ke hari kerja sebelumnya bila H-7 kalender jatuh akhir
// pekan/libur nasional/cuti bersama; sama dengan Agenda/Beranda).
function pengakhiranSectionHTML(k) {
  if (!klienSedangDibimbingUI(k)) return ''; // v1.75: hanya Aktif Bimbingan
  const h7 = k.tgl_akhir ? tanggalPengingatH7(k.tgl_akhir) : '';
  const h7Dimajukan = !!(h7 && (Date.parse(String(k.tgl_akhir).slice(0, 10)) - Date.parse(h7)) / 86400000 > 7);
  return `<div class="divider"></div>
  <div class="card-head"><h3>Pengakhiran</h3>${k.tgl_pengakhiran ? `<span class="badge slate">Diakhiri ${fmtTgl(k.tgl_pengakhiran)}</span>` : (bisaPengakhiranUI(k) ? `<button class="primary sm noprint" onclick="openPengakhiranModal(${k.id})">Akhiri Pembimbingan</button>` : '')}</div>
  ${k.alasan_pengakhiran ? `<dl class="kv"><dt>Alasan pengakhiran</dt><dd>${esc(k.alasan_pengakhiran)}</dd><dt>Tanggal pengakhiran</dt><dd>${fmtTgl(k.tgl_pengakhiran)}</dd>${k.catatan_pengakhiran ? `<dt>Catatan</dt><dd>${esc(k.catatan_pengakhiran)}</dd>` : ''}</dl>` : ''}
  ${k.tgl_akhir && !k.tgl_pengakhiran ? `<div class="notice">Pengingat pengakhiran H-7: <b>${fmtTgl(h7)}</b>${h7Dimajukan ? ' (dimajukan ke hari kerja sebelumnya)' : ''} • jatuh tempo ${fmtTgl(k.tgl_akhir)}</div>` : ''}
  ${!k.tgl_akhir && !k.tgl_pengakhiran ? '<p class="muted small">Tanggal akhir pembimbingan belum diisi.</p>' : ''}`;
}
function openPengakhiranModal(kid) {
  const today = new Date().toISOString().slice(0, 10);
  openModal('Akhiri Pembimbingan',
    `<form id="akhirForm" onsubmit="event.preventDefault(); submitPengakhiran(${kid})">
      <label>Alasan pengakhiran <span class="req">*</span></label><select id="mAkhirAlasan" onchange="document.getElementById('wrapAkhirMeninggal').classList.toggle('hidden', this.value !== 'Meninggal')">${[['Selesai', 'Selesai — masa pembimbingan berakhir'], ['Cabut', 'Cabut — pembimbingan dicabut'], ['Meninggal', 'Meninggal dunia'], ['Pindah', 'Pindah — dipindah ke Bapas lain']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
      <div id="wrapAkhirMeninggal" class="hidden"><div class="notice">Pengakhiran karena meninggal dunia wajib disertai surat pemberitahuan Penjamin/Keluarga (diketahui pemerintah setempat).</div></div>
      <label>Tanggal pengakhiran <span class="req">*</span></label><input id="mAkhirTgl" type="date" value="${today}" required>
      <label>Catatan / alasan rinci</label><textarea id="mAkhirCatatan" rows="2" placeholder="cth: masa pembimbingan berakhir sesuai SK"></textarea>
      <p class="hint">Satu pintu pengakhiran: semua kedudukan aktif klien ini ikut ditutup dan klien menjadi Berakhir — Arsip. Bila jatuh tempo pada hari libur, pengakhiran diambil pada hari kerja berikutnya.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('akhirForm').requestSubmit()">Simpan Pengakhiran</button>`);
}
async function submitPengakhiran(kid) {
  const alasan = $('#mAkhirAlasan').value;
  const body = { alasan, tgl_pengakhiran: $('#mAkhirTgl').value || null, catatan: $('#mAkhirCatatan').value.trim() };
  if (!body.tgl_pengakhiran) { toast('Tanggal pengakhiran wajib diisi.', 'err'); return; }
  if (alasan === 'Meninggal' && !body.catatan) { toast('Pengakhiran karena meninggal dunia wajib diisi catatan (surat pemberitahuan Penjamin/Keluarga).', 'err'); return; }
  try {
    await api('/api/klien/' + kid + '/pengakhiran', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Pembimbingan diakhiri (' + alasan + ').');
    if (CUR_VIEW !== 'profil') return; // v1.20.3
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- v1.27.1 — Cetak hanya tabel/dokumen ----------
   Aturan Fayhsa 12 Des 2026: tombol cetak mencetak tabel/dokumen yang
   dihasilkan saja, bukan halaman keseluruhan. Dokumen disalin ke wadah
   tingkat-atas #printRoot; CSS print menyembunyikan semua anak body lain
   (sidebar, topbar, footer, aplikasi) sehingga hasil cetak/PDF bersih. */
let CETAK_JUDUL_ASLI = null;
function cetakDokumenHTML(html, judul) {
  if (!html || !String(html).trim()) { toast('Belum ada data untuk dicetak. Muat datanya dulu, lalu coba lagi.', 'err'); return; }
  let root = document.getElementById('printRoot');
  if (!root) { root = document.createElement('div'); root.id = 'printRoot'; document.body.appendChild(root); }
  // v1.57 (verifier) — kepanjangan resmi MONALISA di semua cetak:
  // satu baris kaki generik di sini (semua jalur cetak lewat fungsi
  // ini), bukan hanya dokumen cetakV16.
  root.innerHTML = `<div class="print-doc">${html}<p class="muted small">Dicetak dari MONALISA (Monitoring Evaluasi Kinerja Pelayanan Publik ${esc(INST.nama_singkat)}) • ${new Date().toLocaleDateString('id-ID')} — dokumen ini rekap administratif; keputusan hukum tetap diputuskan pejabat berwenang.</p></div>`;
  document.body.classList.add('print-doc-mode');
  if (judul) { CETAK_JUDUL_ASLI = document.title; document.title = judul; }
  let timerBersih = null;
  const bersihkan = () => {
    if (timerBersih) { clearTimeout(timerBersih); timerBersih = null; }
    document.body.classList.remove('print-doc-mode');
    root.innerHTML = '';
    if (CETAK_JUDUL_ASLI !== null) { document.title = CETAK_JUDUL_ASLI; CETAK_JUDUL_ASLI = null; }
    window.removeEventListener('afterprint', bersihkan);
  };
  window.addEventListener('afterprint', bersihkan);
  window.print();
  timerBersih = setTimeout(bersihkan, 10000);
}
function cetakDariElemen(id, judul) {
  const el = document.getElementById(id);
  cetakDokumenHTML(el ? el.innerHTML : '', judul);
}
/* Profil Klien 360 "Cetak Laporan": generate dokumen laporan klien dari data
   yang sudah dimuat di layar (tanpa panggilan API baru). */
// v1.57 — modal Ubah Data Perkara (Profil Klien 360, Bagian
// Registrasi/Admin TU): register Lapas/Rutan, denda/subsider,
// uang pengganti/subsidernya, dan rincian perkara tambahan 1–2
// yang tampil kondisional bila perkara lebih dari satu (centang
// perkara tambahan / data tambahan sudah terisi).
// v1.94 — daftar field perkara modal Ubah Data Perkara DITURUNKAN
// dari daftar Assign Layanan (FIELD_PERKARA_*_LAYANAN_V168 di atas):
// satu sumber, tidak ada dua daftar kembar yang bisa beda diam-diam.
// Bentuk modal [field, label, tipe, contoh] sama seperti sebelumnya.
const FIELD_PERKARA_MODAL_V157 = FIELD_PERKARA_LAYANAN_V168
  .map(([f, , label, contoh, tipe]) => [f, label, tipe || 'text', contoh]);
const FIELD_PERKARA_TAMBAHAN_MODAL_V157 = FIELD_PERKARA_TAMBAHAN_LAYANAN_V168
  .map(([f, , label, contoh, tipe]) => [f, label, tipe || 'text', contoh]);
function openUbahPerkaraModal(kid) {
  const k = CUR_KLIEN;
  if (!k || Number(k.id) !== Number(kid)) { toast('Buka Profil Klien 360 klien ini dulu.', 'err'); return; }
  if (!bisaBagianRegistrasi()) { toast('Ubah data perkara hanya oleh Bagian Registrasi atau Admin TU.', 'err'); return; }
  const adaTambahan = FIELD_PERKARA_TAMBAHAN_MODAL_V157.some(([f]) => String(k[f] || '').trim());
  const isian = ([f, label, tipe, contoh]) =>
    `<div><label>${label}</label><input id="up_${f}" type="${tipe}" placeholder="${esc(contoh)}" value="${esc(k[f] || '')}"${f === 'asal' ? ' list="dl-lapas-rutan"' : ''}></div>`;
  openModal('Ubah Data Perkara — ' + k.nama,
    `<p class="hint">Kosongkan field untuk menghapus isinya. Rincian perkara tambahan diisi bila perkara lebih dari satu.</p>
    <div class="form-grid">${pasalTindakFieldHTML('up', k.pasal || '', k.ref_tindak_pidana_id || '', catatanPerkaraLama(k))}</div>
    <div class="form-grid">${FIELD_PERKARA_MODAL_V157.map(isian).join('')}</div>
    <div style="margin-top:12px"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="upPerkaraLain" ${Number(k.perkara_lain) ? 'checked' : ''}> Perkara lain</label></div>
    <div class="form-grid" style="margin-top:8px"><div class="full"><label>Rincian perkara lain</label><input id="up_perkara_lain_rincian" placeholder="Uraian perkara lain yang sedang berjalan" value="${esc(k.perkara_lain_rincian || '')}"></div></div>
    <div style="margin-top:12px"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="upAdaTambahan" ${adaTambahan ? 'checked' : ''} onchange="document.getElementById('upWrapTambahan').classList.toggle('hidden', !this.checked)"> Ada perkara tambahan (lebih dari satu perkara)</label></div>
    <div id="upWrapTambahan" class="${adaTambahan ? '' : 'hidden'}" style="margin-top:8px">
      <div class="form-grid">${FIELD_PERKARA_TAMBAHAN_MODAL_V157.map(isian).join('')}</div>
    </div>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="simpanUbahPerkara(${k.id})">Simpan Data Perkara</button>`);
}
async function simpanUbahPerkara(kid) {
  const body = { pasal: (document.getElementById('upPasal')?.value || '').trim() || null,
    ref_tindak_pidana_id: document.getElementById('upRefTpId')?.value || null }; // v1.68 satu field
  for (const [f] of [...FIELD_PERKARA_MODAL_V157, ...FIELD_PERKARA_TAMBAHAN_MODAL_V157]) {
    const el = document.getElementById('up_' + f);
    body[f] = el ? (el.value.trim() || null) : null;
  }
  body.perkara_lain = document.getElementById('upPerkaraLain')?.checked ? 1 : 0;
  body.perkara_lain_rincian = document.getElementById('up_perkara_lain_rincian')?.value.trim() || null;
  try {
    await api('/api/klien/' + kid + '/perkara', { method: 'PUT', body: JSON.stringify(body) });
    closeModal();
    toast('Data perkara tersimpan.');
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}

function cetakLaporanKlien() {
  const k = CUR_KLIEN; if (!k) return;
  const penLitmas = penjaminProfilDari(k);
  const pen = penLitmas || k;
  // v1.42 — kelurahan/kecamatan dari penjamin aktif (tabel penjamin);
  // alamat utuh tahap Litmas di bawah tetap tampil apa adanya.
  const penAktif = penjaminAktifProfil(k);
  const keaktifan = k.keaktifan === 'aktif' ? 'Aktif Bimbingan' : k.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan' : k.keaktifan === 'litmas_saja' ? 'Litmas Saja' : 'Berakhir — Arsip';
  const baris = (label, nilai) => (nilai === null || nilai === undefined || String(nilai).replace(/<[^>]+>/g, '').trim() === '' || String(nilai).trim() === '-')
    ? '' : `<tr><td>${label}</td><td>${nilai}</td></tr>`; // v1.96 cetak clean: baris kosong tidak dicetak
  const litmasRows = (k.litmas || []).map(l => { const jl = jenisLitmasByKode(l.jenis_litmas); return `<tr><td>${esc(l.no_permintaan || '-')}${l.no_registrasi_litmas ? `<br>No. Reg Litmas: ${esc(l.no_registrasi_litmas)}` : ''}</td><td>${esc(jl ? jl.nama : (l.jenis_litmas || '-'))}</td><td>${esc(l.pemohon || '-')}</td><td>${fmtTgl(l.tgl_permintaan)}</td><td>${fmtTgl(l.deadline)}</td><td>${esc(l.status_tampilan || l.status || '-')}</td><td>${esc(l.rekomendasi || '—')}</td></tr>`; }).join('');
  const jadwalRows = (k.jadwal || []).map(j => `<tr><td>${esc(jenisJadwalLabel(j.jenis))}</td><td>${fmtTgl(j.tanggal)}</td><td>${esc(j.status || '-')}</td><td>${esc(j.keterangan || '-')}</td></tr>`).join('');
  cetakDokumenHTML(`
  <p class="print-kop"><b>${esc(INST.nama_panjang.toUpperCase())}</b></p>
  <div class="print-klien-kepala">${fotoKlienCetakHTML(k)}<div class="print-klien-judul">
  <h2>Laporan Klien — ${esc(k.nama)}</h2>
  <p class="muted">Nomor Registrasi <b>${esc(noRegTampil(k))}</b> • ${esc(keaktifan)} • Dicetak ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  </div></div>
  <h3>Identitas</h3>
  <table class="print-table"><tbody>
    ${baris('Nama', `<b>${esc(k.nama)}</b>`)}
    ${baris('NIK', esc(k.nik || '-'))}
    ${baris('Tempat / Tanggal Lahir', `${esc(k.tempat_lahir || '-')} / ${fmtTgl(k.tgl_lahir)}`)}
    ${baris('Jenis Kelamin', k.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki')}
    ${baris('Agama', esc(k.agama || '-'))}
    ${baris('Pekerjaan', esc(k.pekerjaan || '-'))}
    ${baris('Pendidikan Terakhir', esc(k.pendidikan_terakhir || '-'))}
    ${baris('Alamat', esc(k.alamat || '-'))}
    ${baris('No. Telepon', esc(k.no_hp || '-'))}
  </tbody></table>
  ${k.keaktifan === 'aktif' ? `<h3>Program &amp; Pembimbingan</h3>
  <table class="print-table"><tbody>
    ${baris('Program', esc(programLabel(k.jenis_program)))}
    ${baris('Periode Pembimbingan', `${fmtTgl(k.tgl_mulai)} s.d. ${fmtTgl(k.tgl_akhir)}`)}
    ${baris('Pembimbing Kemasyarakatan', esc(k.pk_nama || '-'))}
    ${baris('Risiko', esc(k.asesmen_risiko || 'Belum dinilai'))}
  </tbody></table>` : `<h3>Pembimbing Kemasyarakatan</h3>
  <table class="print-table"><tbody>
    ${baris('Pembimbing Kemasyarakatan', esc(k.pk_nama || '-'))}
    ${baris('Risiko', esc(k.asesmen_risiko || 'Belum dinilai'))}
  </tbody></table>`}
  <h3>Perkara</h3>
  <table class="print-table"><tbody>
    ${baris('Pasal & Tindak Pidana', esc([k.tindak_nama, k.pasal ? 'Pasal ' + k.pasal : '', k.uu].filter(Boolean).join(' — ') || '-'))}
    ${baris('Lama Pidana', esc(k.lama_pidana || '-'))}
    ${baris('Instansi Penahan', esc(k.instansi_penahan || '-'))}
    ${k.no_register_lapas_rutan ? baris('No Register Lapas/Rutan', esc(k.no_register_lapas_rutan)) : ''}
    ${k.perkara_utama ? baris('Perkara Utama', esc(k.perkara_utama)) : ''}
    ${k.vonis ? baris('Vonis Pidana', esc(k.vonis)) : ''}
    ${k.denda ? baris('Denda', esc(k.denda) + (k.subsider_pidana ? ' • subsider ' + esc(k.subsider_pidana) : '')) : (k.subsider_pidana ? baris('Subsider Pidana', esc(k.subsider_pidana)) : '')}
    ${k.uang_pengganti ? baris('Uang Pengganti', esc(k.uang_pengganti) + (k.subsider_uang_pengganti ? ' • subsider ' + esc(k.subsider_uang_pengganti) : '')) : (k.subsider_uang_pengganti ? baris('Subsider Uang Pengganti', esc(k.subsider_uang_pengganti)) : '')}
    ${k.status_perkara_tambahan ? baris('Status Perkara Tambahan', esc(k.status_perkara_tambahan)) : ''}
    ${(k.perkara_tambahan_1 || k.no_putusan_tambahan_1 || k.tgl_putusan_tambahan_1 || k.vonis_tambahan_1 || k.denda_tambahan_1 || k.subsider_tambahan_1 || k.uang_pengganti_tambahan_1 || k.subsider_uang_pengganti_tambahan_1) ? baris('Perkara Tambahan 1', esc([k.perkara_tambahan_1, k.no_putusan_tambahan_1 ? 'putusan ' + k.no_putusan_tambahan_1 : '', k.tgl_putusan_tambahan_1 ? fmtTgl(k.tgl_putusan_tambahan_1) : '', k.vonis_tambahan_1 ? 'vonis ' + k.vonis_tambahan_1 : '', k.denda_tambahan_1 ? 'denda ' + k.denda_tambahan_1 : '', k.subsider_tambahan_1 ? 'subsider ' + k.subsider_tambahan_1 : '', k.uang_pengganti_tambahan_1 ? 'uang pengganti ' + k.uang_pengganti_tambahan_1 : '', k.subsider_uang_pengganti_tambahan_1 ? 'subsider UP ' + k.subsider_uang_pengganti_tambahan_1 : ''].filter(Boolean).join(' • '))) : ''}
    ${(k.perkara_tambahan_2 || k.no_putusan_tambahan_2 || k.tgl_putusan_tambahan_2 || k.vonis_tambahan_2 || k.denda_tambahan_2 || k.subsider_tambahan_2 || k.uang_pengganti_tambahan_2 || k.subsider_uang_pengganti_tambahan_2) ? baris('Perkara Tambahan 2', esc([k.perkara_tambahan_2, k.no_putusan_tambahan_2 ? 'putusan ' + k.no_putusan_tambahan_2 : '', k.tgl_putusan_tambahan_2 ? fmtTgl(k.tgl_putusan_tambahan_2) : '', k.vonis_tambahan_2 ? 'vonis ' + k.vonis_tambahan_2 : '', k.denda_tambahan_2 ? 'denda ' + k.denda_tambahan_2 : '', k.subsider_tambahan_2 ? 'subsider ' + k.subsider_tambahan_2 : '', k.uang_pengganti_tambahan_2 ? 'uang pengganti ' + k.uang_pengganti_tambahan_2 : '', k.subsider_uang_pengganti_tambahan_2 ? 'subsider UP ' + k.subsider_uang_pengganti_tambahan_2 : ''].filter(Boolean).join(' • '))) : ''}
  </tbody></table>
  <h3>Penjamin</h3>
  ${penjaminLitmasKosong(pen) && !(penAktif && (penAktif.kelurahan || penAktif.kecamatan)) ? '<p class="muted">Belum ada data penjamin tercatat.</p>' : `<table class="print-table"><tbody>
    ${baris('Nama', esc(pen.penjamin_nama || '-'))}
    ${pen.penjamin_hubungan ? baris('Hubungan', esc(pen.penjamin_hubungan)) : ''}
    ${baris('No KTP', esc(pen.penjamin_ktp || '-'))}
    ${baris('No KK', esc(pen.penjamin_kk || '-'))}
    ${baris('Alamat', esc(pen.penjamin_alamat || '-'))}
    ${penAktif && penAktif.kelurahan ? baris('Kelurahan', esc(penAktif.kelurahan)) : ''}
    ${penAktif && penAktif.kecamatan ? baris('Kecamatan', esc(penAktif.kecamatan)) : ''}
    ${pen.penjamin_tempat_tgl_lahir ? baris('Tempat, Tanggal Lahir', esc(pen.penjamin_tempat_tgl_lahir)) : ''}
    ${baris('No HP Penjamin', esc(pen.penjamin_telp || pen.penjamin_hp || 'Belum ada nomor'))}
    ${pen.penjamin_pernyataan ? baris('Pernyataan Penjamin', 'Sudah diterima') : ''}
  </tbody></table>`}
  <h3>Litmas — Penelitian Kemasyarakatan (${(k.litmas || []).length})</h3>
  ${litmasRows ? `<table class="print-table"><thead><tr><th>No. Permintaan</th><th>Jenis</th><th>Pemohon</th><th>Permintaan</th><th>Tenggat</th><th>Status</th><th>Rekomendasi</th></tr></thead><tbody>${litmasRows}</tbody></table>` : '<p class="muted">Belum ada Litmas.</p>'}
  <h3>Jadwal — Wajib Lapor / Kunjungan Rumah / Konseling (${(k.jadwal || []).length})</h3>
  ${jadwalRows ? `<table class="print-table"><thead><tr><th>Jenis</th><th>Tanggal</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>${jadwalRows}</tbody></table>` : '<p class="muted">Belum ada jadwal.</p>'}
  <p class="muted small">Dokumen ini rekap administratif; penilaian Litmas dibuat Pembimbing Kemasyarakatan dan keputusan hukum tetap diputuskan pejabat berwenang.</p>`,
  'Laporan Klien — ' + k.nama);
}

// v1.24 — changeStatus() DIHAPUS bersama dropdown "Ubah status klien":
// status berubah otomatis mengikuti pembimbingan (keputusan Fayhsa
// 11 Des 2026 12:37 WIB); PUT /api/klien/:id/status kini menolak (410).
async function updateKs(id) {
  try { await api('/api/kerja-sosial/' + id + '/progres', { method: 'PUT', body: JSON.stringify({ jam_selesai: Number($('#ksJam').value) }) }); toast('Progres kerja sosial tersimpan.'); await profil(window._klienId); }
  catch (e) { toast(e.message, 'err'); }
}
async function setJadwal(id, st) {
  try { await api('/api/jadwal/' + id, { method: 'PUT', body: JSON.stringify({ status: st }) }); toast('Jadwal ditandai ' + st + '.'); await profil(window._klienId); }
  catch (e) { toast(e.message, 'err'); }
}
// v1.52 — hasil wajib lapor turunan dicatat tertaut tanggal
// turunannya (bukan membuat jadwal manual dobel); sama di Beranda,
// Profil, dan Pembimbingan.
async function catatHasilWajlap(klienId, tanggalTurunan, st, kembali) {
  try {
    await api('/api/jadwal', { method: 'POST', body: JSON.stringify({ klien_id: klienId, jenis: 'Wajib Lapor', tanggal: tanggalTurunan, tanggal_turunan: tanggalTurunan, status: st }) });
    toast('Hasil wajib lapor dicatat: ' + st + '.');
    if (kembali === 'profil') await profil(klienId);
    else if (kembali === 'pembimbingan') loadPembimbinganList();
    else show('dashboard');
  } catch (e) { toast(e.message, 'err'); }
}
async function askDelDok(id, kid) {
  confirmModal('Hapus Dokumen', 'Hapus dokumen ini secara permanen? File yang dihapus tidak bisa dikembalikan.', 'Hapus', async () => {
    try { const r = await fetch('/api/dokumen/' + id, { method: 'DELETE' }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Gagal menghapus dokumen'); toast('Dokumen dihapus.'); if (CUR_VIEW !== 'profil') return; await profil(kid); }
    catch (e) { toast(e.message, 'err'); }
  });
}

// v1.53 — jenis dokumen dari daftar referensi tertutup (cermin
// JENIS_DOKUMEN_UMUM server; jenis jalur khusus seperti bukti
// pelaksanaan hanya lahir dari jalurnya masing-masing).
const JENIS_DOKUMEN_UMUM = ['Surat Permintaan Litmas', 'Putusan Pengadilan', 'KTP', 'Surat Penjamin', 'Foto Klien (3 posisi)', 'Sidik Jari (Daktiloskopi)', 'Dokumen Penerimaan Klien', 'Dokumen Lain'];
/* ---------- Wizard: pulihkan nilai saat pindah langkah ---------- */

/* ---------- v1.3: helper form Litmas ---------- */
function litmasJenisOptions(sel, kategori) {
  const kat = kategori || (CUR_KLIEN && CUR_KLIEN.kategori) || '';
  return (JENIS_LITMAS.length ? JENIS_LITMAS : DEFAULT_JENIS_LITMAS).map(j => {
    const ket = j.kode === 'ANTAR_BAPAS' ? '2 hari kerja (anak) / 3 hari kerja (dewasa) — pemenuhan data' : `${j.hari_kerja} hari kerja${j.kategori ? ' (' + esc(j.kategori) + ')' : ''}`;
    const kodeRef = kodeRegisterLitmas(j.kode, j.nama, kat);
    return `<option value="${esc(j.kode)}" ${sel === j.kode ? 'selected' : ''}>${esc(j.nama)}${kodeRef ? ' — kode register: ' + esc(kodeRef) : ''} — ${ket}</option>`;
  }).join('');
}
function updateLitmasTenggat(prefix) {
  const jenisEl = document.getElementById(prefix + 'Jenis'), tglEl = document.getElementById(prefix + 'Diterima');
  const dlEl = document.getElementById(prefix + 'Tenggat'), infoEl = document.getElementById(prefix + 'TenggatInfo');
  toggleLitmasAntarBapas(prefix);
  if (!jenisEl || !tglEl) return;
  const j = jenisLitmasByKode(jenisEl.value) || (DEFAULT_JENIS_LITMAS.find(x => x.kode === jenisEl.value));
  if (!j || !tglEl.value) { if (infoEl) infoEl.textContent = 'Pilih jenis Litmas dan tanggal diterima untuk menghitung tenggat otomatis.'; return; }
  // SE 208: Litmas Antar-Bapas — tenggat utama Litmas 3 hari kerja (anak) / 7 hari kerja (dewasa),
  // sedangkan deadline PEMENUHAN DATA antar-Bapas 2 hari (anak) / 3 hari (dewasa), dihitung backend
  // sebagai deadline_pemenuhan_data. Frontend menampilkan keduanya; deadline utama mengikuti backend.
  if (jenisEl.value === 'ANTAR_BAPAS') {
    const kat = (CUR_KLIEN && CUR_KLIEN.kategori) || '';
    const nUtama = kat === 'Anak' ? 3 : 7;
    const nPenuh = kat === 'Anak' ? 2 : 3;
    const dl = tambahHariKerja(tglEl.value, nUtama);
    const dlPenuh = tambahHariKerja(tglEl.value, nPenuh);
    if (infoEl) infoEl.textContent = `Tenggat dihitung otomatis: tgl diterima + ${nUtama} hari kerja (SE PAS-1736/2026) → ${fmtTgl(dl)} (lewati Sabtu–Minggu, libur nasional, dan cuti bersama). Dokumen pemenuhan data ditandatangani Kepala Bapas, diserahkan ke Bapas pemohon paling lambat ${nPenuh} hari (${kat === 'Anak' ? 'anak' : 'dewasa'}) — tenggat pemenuhan: ${fmtTgl(dlPenuh)}.`;
    if (dlEl && !dlEl.dataset.manual) dlEl.value = dl;
    return;
  }
  const dl = tambahHariKerja(tglEl.value, j.hari_kerja);
  if (infoEl) infoEl.textContent = `Tenggat dihitung otomatis: tgl diterima + ${j.hari_kerja} hari kerja (SE PAS-1736/2026) → ${fmtTgl(dl)} (lewati Sabtu–Minggu, libur nasional, dan cuti bersama).`;
  if (dlEl && !dlEl.dataset.manual) dlEl.value = dl;
}
function toggleLitmasAntarBapas(prefix) {
  const jenisEl = document.getElementById(prefix + 'Jenis');
  const w = document.getElementById(prefix + 'WrapAntarBapas');
  if (w) w.classList.toggle('hidden', !jenisEl || jenisEl.value !== 'ANTAR_BAPAS');
}
function litmasTenggatManualHTML(prefix, l) {
  const canManual = can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER']);
  return canManual ? `<label>Alasan tenggat manual (opsional, bila tenggat diubah manual)</label><input id="${prefix}AlasanTenggat" value="${esc(l?.alasan_deadline_manual || '')}" placeholder="cth: Penundaan karena berkas tambahan dari pengadilan">` : '';
}
function litmasPenjaminHTML(p, l) {
  // v1.50 — blok penjamin Revisi Litmas adalah pemilih penjamin
  // aktif/riwayat klien ini (satu sumber tabel penjamin), bukan
  // isian bebas salinan penjamin.
  const pilihan = (l && l.penjamin_pilihan) || [];
  const terpilih = l && (l.penjamin_id || (l.penjamin_tertaut && l.penjamin_tertaut.id));
  return `<div class="section-label">Penjamin perkara ini</div>
  <label>Penjamin aktif / riwayat klien ini</label>
  <select id="${p}PenjaminId">
    <option value="">— Belum dipilih —</option>
    ${pilihan.map(pj => `<option value="${pj.id}" ${String(terpilih) === String(pj.id) ? 'selected' : ''}>${esc(pj.nama)}${pj.hubungan ? ' (' + esc(pj.hubungan) + ')' : ''} — ${esc(pj.status || 'Aktif')}</option>`).join('')}
  </select>
  <p class="hint">Penjamin terpilih jadi aktif; yang lama jadi riwayat. Penjamin baru dari wizard Registrasi / Profil Klien 360.</p>
  ${l && l.penjamin_arsip && !terpilih ? `<p class="hint">Catatan penjamin data lama (arsip): ${esc(l.penjamin_arsip.nama || '-')}.</p>` : ''}`;
}

function litmasExtraFieldsHTML(p, l, today) {
  return `
      <label>Jenis Litmas <span class="req">*</span></label><select id="${p}Jenis" onchange="updateLitmasTenggat('${p}')">${litmasJenisOptions(l?.jenis_litmas)}</select>
      <div class="section-label">Perkara — satu field referensi</div>
      <div class="form-grid">
        ${pasalTindakFieldHTML(p, l?.pasal || '', l?.ref_tindak_pidana_id || '', catatanPerkaraLama(l))}
      </div>
      <div class="form-grid">
        <div><label>Nomor surat masuk</label><input id="${p}NoSuratMasuk" value="${esc(l?.no_surat_masuk || '')}" placeholder="Nomor surat masuk Bapas"></div>
        <div><label>Nomor surat permintaan</label><input id="${p}NoSuratPermintaan" value="${esc(l?.no_surat_permintaan || '')}" placeholder="Nomor surat pemohon"></div>
        <div><label>Nomor surat pelimpahan</label><input id="${p}NoSuratPelimpahan" value="${esc(l?.no_surat_pelimpahan || '')}" placeholder="Bila pelimpahan antar-Bapas"></div>
        <div><label>Tanggal surat pelimpahan</label><input id="${p}TglSuratPelimpahan" type="date" value="${esc(l?.tgl_surat_pelimpahan || '')}"></div>
      </div>
      <div id="${p}WrapAntarBapas" class="${l?.jenis_litmas === 'ANTAR_BAPAS' ? '' : 'hidden'}">
        <div class="form-grid">
          <div><label>Bapas asal (pemohon data)</label><input id="${p}BapasAsal" value="${esc(l?.bapas_asal || '')}" placeholder="cth: ${esc(INST.nama)}" list="dl-upt-aph"></div>
          <div><label>Bapas tujuan (pemberi data)</label><input id="${p}BapasTujuan" value="${esc(l?.bapas_tujuan || '')}" placeholder="cth: Bapas Kelas I Bandung" list="dl-upt-aph"></div>
        </div>
        <p class="hint">Dokumen pemenuhan: maks 2 hari (anak) / 3 hari (dewasa).</p>
      </div>
      <div class="form-grid">
        <div><label>Tanggal diterima <span class="req">*</span></label><input id="${p}Diterima" type="date" value="${esc(l?.tgl_diterima || l?.tgl_permintaan || today)}" onchange="updateLitmasTenggat('${p}')"></div>
        <div><label>Tenggat <span class="req">*</span></label><input id="${p}Tenggat" type="date" value="${esc(l?.deadline || '')}" required onchange="this.dataset.manual='1'" ${l?.alasan_deadline_manual ? 'data-manual="1"' : ''}></div>
      </div>
      <p class="hint" id="${p}TenggatInfo">Tenggat dihitung otomatis: tgl diterima + N hari kerja (SE PAS-1736/2026).</p>
      ${litmasTenggatManualHTML(p, l)}
      <label>Kelengkapan berkas</label><select id="${p}Kelengkapan" onchange="document.getElementById('${p}WrapAlasan').classList.toggle('hidden', this.value !== 'Belum Lengkap')">${['Lengkap', 'Belum Lengkap'].map(s => `<option ${l?.kelengkapan === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <div id="${p}WrapAlasan" class="${l?.kelengkapan === 'Belum Lengkap' ? '' : 'hidden'}"><label>Alasan ketidaklengkapan</label><textarea id="${p}AlasanPenolakan" rows="2" placeholder="Berkas yang kurang…">${esc(l?.alasan_penolakan || '')}</textarea></div>
      <label>Penilaian mutu Litmas</label><input id="${p}PenilaianMutu" value="${esc(l?.penilaian_mutu || '')}" placeholder="cth: Baik — sudah dinilai Kasubsi">
      <div class="section-label">Tanggal tahapan pidana</div>
      <div class="form-grid">${tahapanPidanaHTML(p, l || {})}</div>
      <p class="hint">2/3 masa pidana manual dari surat Lapas; kosongkan bila tidak ada.</p>
      ${litmasPenjaminHTML(p, l)}
`;
}
function litmasExtraBody(p) {
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  return {
    jenis_litmas: v(p + 'Jenis'), tgl_diterima: v(p + 'Diterima') || null,
    kelengkapan: v(p + 'Kelengkapan'), alasan_penolakan: v(p + 'AlasanPenolakan') || null,
    penilaian_mutu: v(p + 'PenilaianMutu') || null,
    deadline: v(p + 'Tenggat') || null,
    alasan_deadline_manual: v(p + 'AlasanTenggat') || null, deadline_alasan: v(p + 'AlasanTenggat') || null,
    bapas_asal: v(p + 'BapasAsal') || null, bapas_tujuan: v(p + 'BapasTujuan') || null,
    pasal: v(p + 'Pasal') || null, ref_tindak_pidana_id: v(p + 'RefTpId') || null, // v1.68 satu field; perkara_utama/uu lama tidak dikirim = tidak ditimpa
    penjamin_id: v(p + 'PenjaminId') ? Number(v(p + 'PenjaminId')) : null,
    ...tahapanPidanaBody(p),
    no_surat_masuk: v(p + 'NoSuratMasuk') || null, no_surat_permintaan: v(p + 'NoSuratPermintaan') || null,
    no_surat_pelimpahan: v(p + 'NoSuratPelimpahan') || null, tgl_surat_pelimpahan: v(p + 'TglSuratPelimpahan') || null,
  };
}

/* ---------- Modal: Litmas (v1.47) ---------- */
// v1.67 — bukti pelaksanaan SATU PINTU di Tugas Saya (Langkah Tugas).
// v1.80 (Fayhsa 16 Des 2026 malam) — tombol + modal Catat
// Pelaksanaan Litmas dihapus seluruhnya dari semua permukaan
// ("berarti ini juga gak usah dong", lalu tombolnya sekalian);
// blok bukti baca-saja ini tinggal dipakai Alur Kasus, dan
// endpoint simpan pelaksanaan di server tetap utuh. Ubah data
// Litmas hanya lewat Ubah Data Litmas (Bagian Registrasi/Admin TU).
function buktiPelaksanaanBacaSajaHTML(l) {
  // v1.80 — tampilan bersih (Fayhsa 16 Des 2026 malam): tanpa
  // tulisan arahan unggah, tanpa nama file mentah; unduhan
  // bernama rapi dari server (jenis + nomor Litmas + tanggal).
  const pel = (l && l.pelaksanaan) || null;
  const baris = (label, dok, extra) => `<div class="meta">${dok ? '✓' : '○'} ${label}${dok
    ? ` ${tombolPreviewHTML(dok.download_url, 'Unduh', label, 'linklike')}${extra || ''}`
    : ' — belum ada'}</div>`;
  const labelSurat = pel && pel.surat_terbaca && pel.surat_terbaca.label_surat
    ? ` • Label surat: <b>${esc(pel.surat_terbaca.label_surat)}</b>` : '';
  return `<div class="section-label">Bukti Pelaksanaan</div>
      ${pel ? baris('Foto pelaksanaan tugas', pel.foto) + baris('Surat tugas', pel.surat_srikandi, labelSurat)
        + baris('Laporan Litmas draft', pel.laporan_draft, pel.versi_draft ? ' • versi ' + esc(pel.versi_draft) : '')
        : '<div class="meta">Belum ada bukti pelaksanaan.</div>'}`;
}
// Ubah Data Litmas — hanya Bagian Registrasi/Admin TU.
async function openLitmasRevisiModal(id) {
  if (!bisaBagianRegistrasi()) { toast('Ubah data Litmas hanya oleh Bagian Registrasi atau Admin TU.', 'err'); return; }
  try {
    const l = await api('/api/litmas/' + id);
    openModal('Ubah Data Litmas — ' + (l.no_permintaan || '#' + l.id),
      `<form id="litRevisiForm" onsubmit="event.preventDefault(); submitLitmasRevisi(${l.id})">
        <p class="muted small">Klien: <b>${esc(l.klien_nama || '-')}</b> • Jalur ubah data Bagian Registrasi — perubahan tercatat sebagai perubahan baru.</p>
        <label>Nomor register Litmas <span class="muted">(otomatis)</span></label><input id="mLitRevNo" class="auto-field" value="${esc(l.no_permintaan || '')}">
        <label>Pemohon <span class="req">*</span></label><input id="mLitRevPemohon" value="${esc(l.pemohon || '')}" list="dl-upt-aph">
        <label>Tanggal surat permintaan</label><input id="mLitRevTgl" type="date" value="${esc(l.tgl_permintaan || '')}">
        <p class="hint">Penunjukan PK: <b>${esc(l.pk_nama || 'belum ditunjuk')}</b> — ganti PK lewat alih tugas resmi di menu Tugas PK, bukan lewat Ubah Data Litmas.</p>
        ${litmasExtraFieldsHTML('mLitRev', l, todayISO(0))}
        <label>Jalur KUHAP (UU 20/2025)</label><select id="mLitRevJalur">${JALUR_KUHAP.map(j => `<option ${l.jalur_kuhap === j ? 'selected' : ''}>${j}</option>`).join('')}</select>
        <label>Alasan koreksi (wajib bila mengubah tahun nomor sesudah anev berjalan — khusus Admin TU)</label><input id="mLitRevAlasan" placeholder="cth: salah ketik nomor permintaan dari surat pemohon">
      </form>`,
      `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('litRevisiForm').requestSubmit()">Simpan Ubah Data</button>`);
    updateLitmasTenggat('mLitRev');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitLitmasRevisi(id) {
  const body = {
    no_permintaan: $('#mLitRevNo').value.trim(), pemohon: $('#mLitRevPemohon').value.trim(),
    tgl_permintaan: $('#mLitRevTgl').value || null,
    jalur_kuhap: $('#mLitRevJalur').value,
    alasan_koreksi: $('#mLitRevAlasan').value.trim() || undefined,
    ...litmasExtraBody('mLitRev'),
  };
  // v1.54 — field penggalian tidak ada di form Ubah Data Litmas,
  // jadi tidak ada yang dibuang diam-diam.
  if (!body.deadline) { toast('Tenggat wajib diisi.', 'err'); return; }
  try {
    await api('/api/litmas/' + id + '/revisi', { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Data Litmas diubah.');
    if (CUR_VIEW === 'litmas') loadLitmasList();
    else if (CUR_KLIEN) await profil(CUR_KLIEN.id);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Modal: Jadwal & Pelanggaran ---------- */
function openJadwalModal(kid) {
  const today = new Date().toISOString().slice(0, 10);
  // v1.58 — jadwal pembimbingan hanya klien Aktif Bimbingan;
  // klien belum terdaftar hanya jadwal Pendampingan/Sidang.
  const aktif = !CUR_KLIEN || String(CUR_KLIEN.id) !== String(kid) || klienSedangDibimbingUI(CUR_KLIEN);
  const jenisPilihan = aktif ? JENIS_JADWAL : JENIS_JADWAL.filter(j => ['Pendampingan', 'Sidang'].includes(j));
  openModal('Tambah Jadwal',
    `<form id="jadwalForm" onsubmit="event.preventDefault(); submitJadwal(${kid})">
      ${aktif ? '' : `<p class="hint">${PESAN_BELUM_TERDAFTAR_UI} Jadwal Wajib Lapor/Kunjungan Rumah/Konseling belum bisa dibuat; jadwal Pendampingan dan Sidang tetap bisa.</p>`}
      <label>Jenis jadwal <span class="req">*</span></label><select id="mJadJenis" onchange="jadwalJenisChange(${kid})">${jenisPilihan.map(j => `<option value="${j}">${jenisJadwalLabel(j)}</option>`).join('')}</select>
      <label>Tanggal <span class="req">*</span></label><input id="mJadTgl" type="date" value="${today}" required>
      <label>Keterangan</label><textarea id="mJadKet" rows="3" placeholder="cth: Wajib lapor bulanan di ${esc(INST.nama_singkat)}"></textarea>
      <p class="hint" id="mJadHint">Wajib Lapor bulanan terjadwal otomatis — berikutnya 1 bulan dari wajib lapor terakhir yang tercatat, atau berjangkar tanggal register/tanggal mulai bila belum ada yang tercatat; bila jatuh hari libur, jadwal digeser ke hari kerja berikutnya.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('jadwalForm').requestSubmit()">Simpan Jadwal</button>`);
  jadwalJenisChange(kid);
}
// Satu definisi berikutnya v2.24: 1 bulan dari wajib lapor
// terakhir tercatat, atau rantai tanggal register/tanggal mulai.
async function jadwalJenisChange(kid) {
  const sel = $('#mJadJenis'), tgl = $('#mJadTgl');
  if (!sel || !tgl) return;
  if (sel.value !== 'Wajib Lapor') return;
  try {
    const d = await api('/api/klien/' + kid + '/wajib-lapor-berikutnya');
    const h = $('#mJadHint');
    if (d && d.tanggal) { tgl.value = d.tanggal; if (h) h.innerHTML = `Wajib lapor berikutnya (${dasarWajlapTeksUI(d)}): <b>${fmtTgl(d.tanggal)}</b>${d.lewat ? ' — sudah lewat dan belum tercatat hadir' : ''}${d.digeser ? ` — tanggal asli ${fmtTgl(d.tanggal_asli)} jatuh hari libur, digeser ke hari kerja berikutnya` : ''} — sudah terjadwal otomatis di Jadwal Pembimbingan; simpan di sini hanya untuk mencatat hasilnya, jadwal manual dobel ditolak.`; }
    else if (d && d.pesan && h) h.textContent = d.pesan;
  } catch (e) { /* biarkan tanggal hari ini */ }
}
async function submitJadwal(kid) {
  const body = { klien_id: kid, jenis: $('#mJadJenis').value, tanggal: $('#mJadTgl').value, keterangan: $('#mJadKet').value.trim() };
  if (!body.tanggal) { toast('Tanggal jadwal wajib diisi.', 'err'); return; }
  try { await api('/api/jadwal', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Jadwal berhasil ditambahkan.'); if (CUR_VIEW !== 'profil') return; await profil(kid); }
  catch (e) { toast(e.message, 'err'); }
}
// v1.94 — satu modal Catat Pelanggaran untuk dua permukaan:
// Profil 360 (kid terisi, klien tetap) dan menu Pelanggaran &
// Pencabutan (kid kosong, pilih klien Aktif Bimbingan). Isian,
// endpoint, dan validasi sama persis; sesudah simpan kembali ke
// permukaan asal.
function openPelanggaranModal(kid, asal) {
  const dariMenu = asal === 'menu';
  openModal('Catat Pelanggaran',
    `<form id="pelForm" onsubmit="event.preventDefault(); submitPelanggaran(${dariMenu ? 'null' : kid}, '${dariMenu ? 'menu' : 'profil'}')">
      ${dariMenu ? klienPickerHTML('pelAdd', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan') : ''}
      <label>Jenis pelanggaran <span class="req">*</span></label>
      <input id="mPelJenis" list="pelJenisList" placeholder="cth: Tidak wajib lapor" required>
      <datalist id="pelJenisList"><option>Tidak wajib lapor</option><option>Melanggar syarat program</option><option>Berada di luar wilayah tanpa izin</option><option>Tindak pidana baru</option><option>Lainnya</option></datalist>
      <label>Tanggal <span class="req">*</span></label><input id="mPelTgl" type="date" value="${todayISO(0)}" required>
      <label>Keterangan</label><textarea id="mPelKet" rows="2" placeholder="Uraian singkat kejadian"></textarea>
      <label>Tindak lanjut</label><input id="mPelTindak" placeholder="cth: Pemanggilan & pembinaan oleh PK">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelForm').requestSubmit()">Simpan Pelanggaran</button>`);
}
async function submitPelanggaran(kid, asal) {
  const klienId = asal === 'menu' ? pickedKlien('pelAdd') : kid;
  if (!klienId) { toast('Pilih klien dulu (Cari \u2192 pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(klienId), jenis: $('#mPelJenis').value.trim(), tanggal: $('#mPelTgl').value, keterangan: $('#mPelKet').value.trim(), tindak_lanjut: $('#mPelTindak').value.trim() };
  if (!body.jenis || !body.tanggal) { toast('Jenis dan tanggal pelanggaran wajib diisi.', 'err'); return; }
  try {
    await api('/api/pelanggaran', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Pelanggaran tercatat.');
    if (asal === 'menu') { PEL.page = 1; loadPelanggaranList(); loadPelanggaranRekap(); return; }
    CUR_TAB = 'jadwal'; if (CUR_VIEW !== 'profil') return; await profil(klienId);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Referensi ---------- */
// v1.15 — desain ulang total: satu sistem tab untuk SEMUA 15 jenis
// referensi (dulu: chip-cloud 9 jenis lama + form tambah terpisah di atas,
// lalu 6 tab baru — Tindak Pidana muncul 2×, 2 alur tambah berbeda).
// Tambah/ubah/hapus hanya lewat tombol di tiap tab (openRefBaruEditor).
async function renderReferensi(v) {
  // v1.63 — PK tidak melihat menu ini (termasuk lewat alamat langsung);
  // pilihan form tetap jalan. Pejabat/Registrasi lihat saja.
  if (!bisaLihatReferensi()) {
    v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><h2>Referensi</h2></div><p class="muted" style="margin:0">Menu Referensi khusus pejabat, Registrasi, dan Admin TU. Pilihan pada form tetap bisa Anda pakai seperti biasa.</p></div>`;
    return;
  }
  v.innerHTML = `<div class="card anim-in-1 ref-card"><div class="card-head ref-head"><h2>Referensi</h2><span class="chip ${bisaKelolaReferensi() ? 'gold' : ''}">${bisaKelolaReferensi() ? 'Kelola' : 'Lihat saja'}</span></div>
  ${refBaruSectionsHTML()}</div>`;
  cariRefBaru(REF_TAB_AKTIF);
}

/* ---------- v1.5: kelola referensi baru ---------- */
const KATEGORI_TP_LABEL = { 1: 'Politik / Makar / Keamanan Negara', 2: 'Pidana Khusus (UU sektoral, korupsi, terorisme, pembunuhan)', 3: 'Pemalsuan / Penipuan / Kesusilaan / Mata Uang', 4: 'Terhadap Orang & Lalu Lintas', 5: 'Ketertiban / Harta Benda', 6: 'Pelanggaran / Penadahan / Perjudian', 7: 'Ketentuan Umum Pidana' };
const REF_BARU_CFG = {
  'tindak-pidana': { label: 'Tindak Pidana (Pasal)', plural: 'pasal',
    cols: [['pasal', 'Pasal'], ['ayat', 'Ayat'], ['undang_undang', 'UU'], ['nama_baku', 'Nama Baku'], ['status', 'Lapis'], ['padanan_pasal', 'Padanan'], ['kategori_nama', 'Kategori'], ['perkara', 'Perkara']],
    fields: [
      { k: 'perkara', l: 'Perkara' }, { k: 'pasal', l: 'Pasal (nomor saja, cth: 362)' },
      { k: 'undang_undang', l: 'Undang-Undang (cth: KUHP / UU No. 1 Tahun 2023)' },
      { k: 'aturan_uu', l: 'Aturan UU' }, { k: 'pasal_uu_perkara', l: 'Pasal UU Perkara' },
      { k: 'kategori', l: 'Kategori', type: 'select', opts: [['', '— belum dilengkapi —'], ['1', '1 — Politik / Makar / Keamanan Negara'], ['2', '2 — Pidana Khusus'], ['3', '3 — Pemalsuan / Penipuan / Kesusilaan / Mata Uang'], ['4', '4 — Terhadap Orang & Lalu Lintas'], ['5', '5 — Ketertiban / Harta Benda'], ['6', '6 — Pelanggaran / Penadahan / Perjudian'], ['7', '7 — Ketentuan Umum Pidana']] },
      { k: 'tindak_pidana', l: 'Tindak Pidana' }, { k: 'nama_baku', l: 'Nama Baku' },
      { k: 'ayat', l: 'Ayat (cth: 1)' },
      { k: 'dasar_hukum', l: 'Dasar Hukum', type: 'select', opts: [['', '— otomatis dari UU —'], ['KUHP_LAMA', 'KUHP lama'], ['KUHP_BARU', 'KUHP UU 1/2023'], ['UU_KHUSUS', 'UU khusus']] },
      { k: 'status', l: 'Lapis', type: 'select', opts: [['', '— otomatis —'], ['AKTIF', 'Aktif (2026+)'], ['HISTORIS', 'Historis'], ['NONAKTIF', 'Nonaktif (salah catat)']] }],
    filter: { label: 'Lapis', opts: [['', 'Semua lapis'], ['AKTIF', 'Aktif (2026+)'], ['HISTORIS', 'Historis'], ['NONAKTIF', 'Nonaktif'], ['perlu', '⚠ Perlu dilengkapi']] } },
  'upt-aph': { label: 'UPT & APH', plural: 'UPT/APH',
    cols: [['nama', 'Nama'], ['jenis', 'Jenis']],
    fields: [{ k: 'nama', l: 'Nama (cth: Lapas Kelas I Cipinang)' }, { k: 'jenis', l: 'Jenis', type: 'select', opts: [['LAPAS', 'Lapas'], ['RUTAN', 'Rutan'], ['LPKA', 'LPKA'], ['BAPAS', 'Bapas'], ['APH', 'APH (Polisi/Jaksa/Pengadilan/Pemda)'], ['LAINNYA', 'Lainnya']] }],
    filter: { label: 'Jenis', opts: [['', 'Semua jenis'], ['LAPAS', 'Lapas'], ['RUTAN', 'Rutan'], ['LPKA', 'LPKA'], ['BAPAS', 'Bapas'], ['APH', 'APH'], ['LAINNYA', 'Lainnya']] } },
  'pendidikan': { label: 'Pendidikan', plural: 'jenjang',
    cols: [['urutan', 'Urutan'], ['nama', 'Nama']],
    fields: [{ k: 'nama', l: 'Nama (cth: Lulus SMA)' }, { k: 'urutan', l: 'Urutan jenjang (1–24)', type: 'number' }] },
  'pekerjaan': { label: 'Pekerjaan', plural: 'pekerjaan',
    cols: [['nama', 'Nama']],
    fields: [{ k: 'nama', l: 'Nama (cth: Wiraswasta / Wirausaha)' }] },
  'hubungan': { label: 'Hubungan Penjamin', plural: 'hubungan',
    cols: [['urutan', 'Urutan'], ['nama', 'Nama']],
    fields: [{ k: 'nama', l: 'Nama (cth: Ibu)' }, { k: 'urutan', l: 'Urutan tampil di pilihan', type: 'number' }] },
  'jenis-litmas': { label: 'Kode Litmas Lama', plural: 'kode', bacaSaja: true,
    cols: [['kelompok', 'Kelompok'], ['jenis', 'Jenis'], ['kode', 'Kode'], ['nama_litmas', 'Nama Litmas']],
    fields: [
      { k: 'kelompok', l: 'Kelompok', type: 'select', opts: [['DEWASA', 'Litmas Dewasa'], ['ANAK', 'Litmas Anak'], ['PENDAMPINGAN_ANAK', 'Pendampingan Anak'], ['UMUM', 'Kode Umum']] },
      { k: 'jenis', l: 'Jenis (cth: Pembebasan Bersyarat)' }, { k: 'kode', l: 'Kode (cth: PB.D — kosongkan bila belum ada kodenya)' },
      { k: 'nama_litmas', l: 'Nama Litmas (cth: Litmas Pembebasan Bersyarat)' }],
    filter: { label: 'Kelompok', opts: [['', 'Semua kelompok'], ['DEWASA', 'Dewasa'], ['ANAK', 'Anak'], ['PENDAMPINGAN_ANAK', 'Pendampingan Anak'], ['UMUM', 'Umum']] } },
  // v1.22 — penerbit dasar hukum (Q4): dipakai dropdown Penerbit di form
  // registrasi klien aktif; dikelola ADMIN_TU lewat tab ini.
  'penerbit-dasar-hukum': { label: 'Penerbit Dasar Hukum', plural: 'penerbit',
    cols: [['nama', 'Nama']],
    fields: [{ k: 'nama', l: 'Nama (cth: Ditjenpas / PN ' + INST.kota + ')' }] },
  // v1.15 — 9 jenis lama (dulu tampil sebagai chip-cloud + form tambah
  // terpisah di atas). Kini satu sistem tab yang sama dengan 6 jenis baru.
  // `lama: true` = endpoint generik /api/ref/:type (array polos, tanpa
  // pagination server) — cari/filter dikerjakan di sisi klien (cariRefBaru).
  // `lookup` = tampilkan nama induk, bukan id angka. `opts` boleh berupa
  // fungsi supaya pilihan dropdown selalu memakai REFS terbaru.
  'provinsi': { label: 'Provinsi', plural: 'provinsi', lama: true,
    cols: [['nama', 'Nama']],
    fields: [{ k: 'nama', l: 'Nama (cth: DKI Jakarta)' }] },
  'kota': { label: 'Kota/Kabupaten', plural: 'kota/kabupaten', lama: true,
    cols: [['nama', 'Nama'], ['provinsi_id', 'Provinsi']],
    fields: [{ k: 'nama', l: 'Nama (cth: ' + INST.kota + ')' }, { k: 'provinsi_id', l: 'Provinsi', type: 'select', opts: () => [['', '— pilih provinsi —'], ...(REFS.provinsi || []).map(x => [String(x.id), x.nama])] }],
    lookup: { provinsi_id: () => REFS.provinsi } },
  'kecamatan': { label: 'Kecamatan', plural: 'kecamatan', lama: true,
    cols: [['nama', 'Nama'], ['kota_id', 'Kota/Kabupaten']],
    fields: [{ k: 'nama', l: 'Nama (cth: ' + instKecContoh() + ')' }, { k: 'kota_id', l: 'Kota/Kabupaten', type: 'select', opts: () => [['', '— pilih kota —'], ...(REFS.kota || []).map(x => [String(x.id), x.nama])] }],
    lookup: { kota_id: () => REFS.kota } },
  'kelurahan': { label: 'Kelurahan', plural: 'kelurahan', lama: true,
    cols: [['nama', 'Nama'], ['kecamatan_id', 'Kecamatan']],
    fields: [{ k: 'nama', l: 'Nama (cth: Kemanggisan)' }, { k: 'kecamatan_id', l: 'Kecamatan', type: 'select', opts: () => [['', '— pilih kecamatan —'], ...(REFS.kecamatan || []).map(x => [String(x.id), x.nama])] }],
    filter: { label: 'Kecamatan', filterCol: 'kecamatan_id', opts: () => [['', 'Semua kecamatan'], ...(REFS.kecamatan || []).map(x => [String(x.id), x.nama])] },
    lookup: { kecamatan_id: () => REFS.kecamatan } },
  'lapas': { label: 'Lapas', plural: 'lapas', lama: true,
    cols: [['nama', 'Nama'], ['kota', 'Kota']],
    fields: [{ k: 'nama', l: 'Nama (cth: Lapas Kelas I Cipinang)' }, { k: 'kota', l: 'Kota (cth: Jakarta Timur)' }] },
  'rutan': { label: 'Rutan', plural: 'rutan', lama: true,
    cols: [['nama', 'Nama'], ['kota', 'Kota']],
    fields: [{ k: 'nama', l: 'Nama (cth: Rutan Kelas I Jakarta Pusat)' }, { k: 'kota', l: 'Kota (cth: Jakarta Pusat)' }] },
  // v1.53 — jenis Litmas SATU tabel referensi resmi (jenis_litmas):
  // kode/nama/hari kerja/tahap/kategori dipakai deadline, tahap alur,
  // label, dan daftar layanan Litmas wizard. Endpoint lama generik.
  'jenis_litmas': { label: 'Jenis Litmas', plural: 'jenis Litmas', lama: true,
    cols: [['kode', 'Kode'], ['nama', 'Nama'], ['hari_kerja', 'Hari Kerja'], ['tahap', 'Tahap'], ['kategori', 'Kategori']],
    fields: [{ k: 'kode', l: 'Kode (cth: PB)' }, { k: 'nama', l: 'Nama (cth: Litmas Pembebasan Bersyarat)' }, { k: 'hari_kerja', l: 'Hari kerja tenggat', type: 'number' }, { k: 'tahap', l: 'Tahap', type: 'select', opts: [['PRA_AJUDIKASI', 'Pra-Ajudikasi'], ['AJUDIKASI', 'Ajudikasi'], ['PASCA_AJUDIKASI', 'Pasca-Ajudikasi']] }, { k: 'kategori', l: 'Kategori', type: 'select', opts: [['Dewasa', 'Dewasa'], ['Anak', 'Anak'], ['', 'Dewasa & Anak']] }] },
  'jenis_program': { label: 'Jenis Program', plural: 'program', lama: true,
    cols: [['kode', 'Kode'], ['nama', 'Nama'], ['deskripsi', 'Deskripsi']],
    fields: [{ k: 'kode', l: 'Kode (cth: PB)' }, { k: 'nama', l: 'Nama (cth: Pembebasan Bersyarat)' }, { k: 'deskripsi', l: 'Deskripsi' }] },
  'mitra': { label: 'Mitra Kerja Sosial', plural: 'mitra', lama: true,
    cols: [['nama', 'Nama'], ['jenis', 'Jenis'], ['alamat', 'Alamat'], ['kecamatan_id', 'Kecamatan']],
    fields: [{ k: 'nama', l: 'Nama (cth: Balai Latihan Kerja ' + INST.kota + ')' }, { k: 'jenis', l: 'Jenis (cth: Pelatihan Kerja)' }, { k: 'alamat', l: 'Alamat' }, { k: 'kecamatan_id', l: 'Kecamatan', type: 'select', opts: () => [['', '— tidak ada —'], ...(REFS.kecamatan || []).map(x => [String(x.id), x.nama])] }],
    lookup: { kecamatan_id: () => REFS.kecamatan } },
};
// v1.15 — 15 tab referensi dikelompokkan jadi 2 baris berlabel supaya tidak
// menumpuk dalam satu baris panjang.
const REF_GROUPS = [
  { id: 'wilayah', label: 'Wilayah & Umum', keys: ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'lapas', 'rutan', 'upt-aph', 'mitra', 'jenis_program', 'pendidikan', 'pekerjaan', 'hubungan'] },
  { id: 'pidana', label: 'Pidana & Litmas', keys: ['tindak-pidana', 'jenis_litmas', 'jenis-litmas', 'penerbit-dasar-hukum'] },
];
// v1.15 — helper: opsi select/filter boleh berupa array atau fungsi
// (fungsi dibaca tiap kali supaya memakai REFS terbaru).
function refOpts(o) { return typeof o === 'function' ? (o() || []) : (o || []); }
// v1.63 — tombol kelola hanya Admin TU; pejabat/Registrasi tanpa
// tombol Tambah/Ubah/Hapus. Matriks yang lebih ketat tetap dihormati.
function refBisa(aksi) {
  if (aksi === 'lihat') {
    if (!bisaLihatReferensi()) return false;
    const hLihat = hakAksi('referensi', 'lihat');
    return hLihat !== null ? hLihat : true;
  }
  if (!bisaKelolaReferensi()) return false;
  const h = hakAksi('referensi', aksi);
  return h !== null ? h : true;
}
const REF_BARU_CAN_MANAGE = () => refBisa('buat');
// v1.7 — 6 tabel referensi dalam tab (satu tab aktif; hitungan isi tampil
// di label tab setelah data dimuat).
let REF_TAB_AKTIF = 'tindak-pidana';
function showRefTab(key) {
  REF_TAB_AKTIF = key;
  Object.keys(REF_BARU_CFG).forEach(k => {
    const btn = document.getElementById('refTabBtn-' + k);
    if (btn) { btn.classList.toggle('active', k === key); btn.setAttribute('aria-selected', k === key); }
  });
  const wrap = document.getElementById('refPanelWrap');
  if (wrap) wrap.innerHTML = refPanelHTML(key);
  const btnAktif = document.getElementById('refTabBtn-' + key);
  if (btnAktif && btnAktif.scrollIntoView) btnAktif.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  cariRefBaru(key);
}
function refPanelHTML(key) {
  const cfg = REF_BARU_CFG[key];
  // v1.63 — panel ringkas: judul + jumlah, cari/filter/tambah satu
  // baris bila muat (data-tb135: toolbar ini tidak dirapikan ulang
  // jadi dua baris; dropdown filter tetap bisa diketik bila panjang).
  return `
  <div class="ref-tab-panel" id="refTab-${key}">
  <div class="ref-panel-head"><h3>${cfg.label}</h3><span class="chip" id="refBaruCount-${key}">…</span></div>
  <div class="ref-toolbar" data-tb135="1">
    <div class="search"><input id="refBaruQ-${key}" aria-label="Cari ${cfg.label}" placeholder="Cari ${cfg.label.toLowerCase()}…" oninput="debounced('refbaru-${key}', () => cariRefBaru('${key}'), 400)"></div>
    ${cfg.filter ? `<div class="ref-filter"><select id="refBaruF-${key}" aria-label="${cfg.filter.label}" onchange="cariRefBaru('${key}')">${refOpts(cfg.filter.opts).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>` : ''}
    ${refBisa('buat') && !cfg.bacaSaja ? `<div class="btn-row"><button class="primary" onclick="openRefBaruEditor('${key}')">+ Tambah</button></div>` : ''}
  </div>
  <div id="refBaruList-${key}">${skeletonSection('daftar')}</div></div>`;
}
function refBaruSectionsHTML() {
  const tabBtn = key => `<button type="button" role="tab" aria-selected="${key === REF_TAB_AKTIF}" id="refTabBtn-${key}" class="${key === REF_TAB_AKTIF ? 'active' : ''}" onclick="showRefTab('${key}')">${REF_BARU_CFG[key].label} <span class="tab-count" id="refTabCount-${key}"></span></button>`;
  const tabs = REF_GROUPS.map(g => `<div class="section-label ref-group-label">${g.label}</div><div class="tabs tabs-wrap ref-tabs" role="tablist" aria-label="${g.label}">${g.keys.map(tabBtn).join('')}</div>`).join('');
  return tabs + `<div id="refPanelWrap">${refPanelHTML(REF_TAB_AKTIF)}</div>`;
}
async function cariRefBaru(key) {
  const cfg = REF_BARU_CFG[key];
  const box = document.getElementById('refBaruList-' + key);
  if (!box || !cfg) return;
  // v1.15 — opsi filter dinamis (kelurahan per kecamatan) di-refresh tiap
  // kali supaya kecamatan yang baru ditambah langsung muncul di filter.
  if (cfg.lama && cfg.filter && typeof cfg.filter.opts === 'function') {
    const sel = document.getElementById('refBaruF-' + key);
    if (sel) {
      const cur = sel.value;
      sel.innerHTML = refOpts(cfg.filter.opts).map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
      sel.value = cur;
    }
  }
  const q = (document.getElementById('refBaruQ-' + key) || {}).value || '';
  const f = (document.getElementById('refBaruF-' + key) || {}).value || '';
  // v1.15 — nilai sel: lookup nama induk (bukan id angka); string kosong
  // tampil '—' (dulu '' lolos operator ?? sehingga sel tampak kosong).
  const cellVal = (r, k) => {
    if (k === 'kategori_nama') return r.kategori_nama || KATEGORI_TP_LABEL[r.kategori] || '— perlu dilengkapi';
    if (k === 'tindak_pidana' && key === 'tindak-pidana' && r.perlu_dilengkapi) return (r.tindak_pidana || '—') + ' ⚠';
    if (k === 'status' && key === 'tindak-pidana') return r.status === 'AKTIF' ? 'Aktif' : r.status === 'HISTORIS' ? 'Historis' : r.status === 'NONAKTIF' ? 'Nonaktif' : '—';
    if (k === 'padanan_pasal' && key === 'tindak-pidana') return r.padanan_pasal ? 'Pasal ' + r.padanan_pasal + (r.padanan_ayat ? ' ayat (' + r.padanan_ayat + ')' : '') : '—';
    if (cfg.lookup && cfg.lookup[k]) {
      const v = r[k];
      if (v === null || v === undefined || String(v).trim() === '') return '—';
      const hit = (cfg.lookup[k]() || []).find(x => String(x.id) === String(v));
      return hit ? (hit.nama || hit.kode || String(hit.id)) : '—';
    }
    const v = r[k];
    return (v === null || v === undefined || String(v).trim() === '') ? '—' : v;
  };
  try {
    let rows, total;
    if (cfg.lama) {
      // Endpoint generik mengembalikan array polos (kontrak lama yang
      // dipakai form registrasi) — cari/filter/pagination di sisi klien.
      const d = await api('/api/ref/' + key);
      let semua = Array.isArray(d) ? d : (d.rows || []);
      if (q.trim()) {
        const ql = q.trim().toLowerCase();
        semua = semua.filter(r => cfg.cols.some(([k]) => String(cellVal(r, k)).toLowerCase().includes(ql)));
      }
      if (f && cfg.filter && cfg.filter.filterCol) {
        semua = semua.filter(r => String(r[cfg.filter.filterCol] ?? '') === f);
      }
      total = semua.length;
      rows = semua.slice(0, 50);
    } else {
      const params = new URLSearchParams({ limit: 50 });
      if (q.trim()) params.set('q', q.trim());
      if (f) {
        if (key === 'tindak-pidana' && f === 'perlu') params.set('perlu_dilengkapi', '1');
        else if (key === 'tindak-pidana') params.set('status', f);
        else if (key === 'upt-aph') params.set('jenis', f);
        else if (key === 'jenis-litmas') params.set('kelompok', f);
      }
      const d = await api('/api/ref/' + key + '?' + params.toString());
      rows = d.rows || [];
      total = d.total ?? rows.length;
    }
    window._refBaruRows = window._refBaruRows || {};
    window._refBaruRows[key] = rows;
    const countEl = document.getElementById('refBaruCount-' + key);
    if (countEl) countEl.textContent = total + ' ' + cfg.plural;
    const tabCountEl = document.getElementById('refTabCount-' + key);
    if (tabCountEl) tabCountEl.textContent = '(' + total + ')';
    if (!rows.length) { box.innerHTML = emptyState('📭', (q.trim() || f) ? 'Tidak ada hasil yang cocok' : 'Belum ada data', (q.trim() || f) ? 'Coba kata kunci lain atau hapus filter.' : (refBisa('buat') && !cfg.bacaSaja ? 'Tambah data baru dengan tombol + Tambah.' : '')); return; }
    const bisaUbah = refBisa('ubah') && !cfg.bacaSaja, bisaHapus = refBisa('hapus') && !cfg.bacaSaja;
    const manage = bisaUbah || bisaHapus;
    box.innerHTML = `<div class="table-wrap ref-table-wrap"><table class="ref-table"><thead><tr>${cfg.cols.map(([, l]) => `<th>${l}</th>`).join('')}${manage ? '<th><span class="sr-only">Aksi</span></th>' : ''}</tr></thead><tbody>
      ${rows.map(r => `<tr>${cfg.cols.map(([k]) => `<td>${esc(cellVal(r, k))}</td>`).join('')}${manage ? `<td class="ref-aksi">${bisaUbah ? `<button class="ghost sm" onclick="openRefBaruEditor('${key}', ${r.id})">Ubah</button>` : ''} ${bisaHapus ? `<button class="danger sm" onclick="askHapusRefBaru('${key}', ${r.id})">Hapus</button>` : ''}</td>` : ''}</tr>`).join('')}
    </tbody></table></div>${total > rows.length ? `<p class="muted small ref-note">Menampilkan ${rows.length} dari ${total} — persempit dengan pencarian.</p>` : ''}`;
  } catch (e) { box.innerHTML = `<p class="muted small">Gagal memuat: ${esc(e.message)}</p>`; }
}
function openRefBaruEditor(key, id) {
  const cfg = REF_BARU_CFG[key];
  const row = id ? (window._refBaruRows[key] || []).find(r => String(r.id) === String(id)) : null;
  const fieldHTML = f => {
    const val = row ? (row[f.k] ?? '') : '';
    if (f.type === 'select') return `<label>${f.l}</label><select id="mRef-${f.k}">${refOpts(f.opts).map(([v, l]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return `<label>${f.l}</label><input id="mRef-${f.k}" type="${f.type === 'number' ? 'number' : 'text'}" value="${esc(val)}">`;
  };
  openModal((row ? 'Ubah ' : 'Tambah ') + cfg.label,
    `<form id="refBaruForm" onsubmit="event.preventDefault(); simpanRefBaru('${key}', ${id || 'null'})">${cfg.fields.map(fieldHTML).join('')}
    ${key === 'tindak-pidana' ? '<p class="hint">Baris tanpa kategori/tindak pidana ditandai "perlu dilengkapi".</p>' : ''}
    ${key === 'jenis_litmas' ? '<p class="hint">Jenis Litmas resmi satu tabel — perubahan langsung dipakai tenggat &amp; daftar layanan wizard.</p>' : ''}</form>`,
    `${row ? `<button class="danger" onclick="askHapusRefBaru('${key}', ${id})">Hapus</button>` : ''}<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('refBaruForm').requestSubmit()">Simpan</button>`);
}
async function simpanRefBaru(key, id) {
  const cfg = REF_BARU_CFG[key];
  const body = {};
  for (const f of cfg.fields) {
    const el = document.getElementById('mRef-' + f.k);
    let v = el ? el.value : '';
    if (f.type === 'number') v = v === '' ? null : Number(v);
    else v = (v || '').trim() || null;
    body[f.k] = v;
  }
  try {
    if (id) await api('/api/ref/' + key + '/' + id, { method: 'PUT', body: JSON.stringify(body) });
    else await api('/api/ref/' + key, { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Referensi tersimpan.');
    await loadRefs(); cariRefBaru(key);
  } catch (e) { toast(e.message, 'err'); }
}
function askHapusRefBaru(key, id) {
  const row = (window._refBaruRows[key] || []).find(r => String(r.id) === String(id));
  const nama = row ? (row.nama || row.perkara || row.tindak_pidana || row.kode || ('#' + id)) : ('#' + id);
  confirmModal('Hapus referensi?', `Hapus <b>${esc(nama)}</b> dari ${REF_BARU_CFG[key].label}? Data klien yang sudah memakai referensi ini tidak ikut terhapus.`, 'Hapus', async () => {
    try { await api('/api/ref/' + key + '/' + id, { method: 'DELETE' }); closeModal(); toast('Referensi dihapus.'); await loadRefs(); cariRefBaru(key); }
    catch (e) { toast(e.message, 'err'); }
  });
}


/* ---------- Arsip Data v1.34 (khusus Admin TU) ---------- */
// Arsip = soft-delete data salah input (klien, penjamin, Litmas,
// assign layanan). Data terarsip tidak tampil di daftar/pencarian/
// Beranda/laporan dan tidak ikut hitungan; riwayat tetap utuh dan
// data bisa dipulihkan dari menu ini. Semua tercatat audit.
let ARSIP_CTX = null;
let ARSIP_FILTER = { jenis: '', q: '' };
const ARSIP_JENIS_LABEL = { klien: 'Klien', penjamin: 'Penjamin', litmas: 'Litmas', layanan: 'Assign layanan', pendampingan: 'Pendampingan' };
function openArsipModal(jenis, id, label, after) {
  if (!bisaArsip()) { toast('Arsip data hanya untuk Admin TU.', 'err'); return; }
  ARSIP_CTX = { jenis, id, label, after: after || 'profil' };
  openModal('Arsipkan ' + (ARSIP_JENIS_LABEL[jenis] || 'Data'),
    `<p>Arsipkan <b>${esc(label)}</b>?</p>
     <p class="hint">Data terarsip hilang dari daftar/laporan, riwayat tetap ada, bisa dipulihkan di Arsip Data. Tercatat atas nama Anda.</p>
     <label>Alasan (boleh dikosongkan)</label>
     <textarea id="arsipAlasan" rows="2" placeholder="mis. salah input, data ganda, salah assign layanan"></textarea>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="danger solid" onclick="submitArsip()">Arsipkan</button>`);
}
async function submitArsip() {
  if (!ARSIP_CTX) return;
  const { jenis, id, after } = ARSIP_CTX;
  const alasan = ($('#arsipAlasan') || {}).value || '';
  try {
    await api('/api/arsip/' + jenis + '/' + id, { method: 'POST', body: JSON.stringify({ alasan: alasan.trim() || null }) });
    closeModal();
    toast('Data diarsipkan. Lihat atau pulihkan dari menu Arsip Data.');
    ARSIP_CTX = null;
    if (after === 'arsip') { await renderArsip($('#appView')); return; }
    if (after === 'pendampingan' && CUR_VIEW === 'pendampingan') { loadPendampinganList(); return; }
    if (jenis === 'klien') { show('klien'); return; }
    if (CUR_VIEW === 'profil' && CUR_KLIEN) await profil(CUR_KLIEN.id);
  } catch (e) { toast(e.message, 'err'); }
}
function pulihkanArsip(jenis, id, label, after) {
  if (!bisaArsip()) { toast('Arsip data hanya untuk Admin TU.', 'err'); return; }
  confirmModal('Pulihkan dari Arsip', `Pulihkan ${ARSIP_JENIS_LABEL[jenis] || 'data'} "${label}"? Data akan tampil dan ikut hitungan lagi seperti semula.`, 'Pulihkan', async () => {
    try {
      await api('/api/arsip/' + jenis + '/' + id + '/pulihkan', { method: 'POST', body: JSON.stringify({}) });
      toast('Data dipulihkan dari arsip.');
      if (after === 'arsip') { await renderArsip($('#appView')); return; }
      if (CUR_VIEW === 'profil' && CUR_KLIEN) await profil(CUR_KLIEN.id);
    } catch (e) { toast(e.message, 'err'); }
  });
}
async function renderArsip(v) {
  if (!bisaArsip()) { v.innerHTML = '<div class="alert">Menu Arsip Data hanya untuk Admin TU.</div>'; return; }
  let d;
  try {
    const qs = new URLSearchParams();
    if (ARSIP_FILTER.jenis) qs.set('jenis', ARSIP_FILTER.jenis);
    if (ARSIP_FILTER.q) qs.set('q', ARSIP_FILTER.q);
    d = await api('/api/arsip' + (qs.toString() ? '?' + qs.toString() : ''));
  } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat arsip: ${esc(e.message)}</div>`; return; }
  const r = d.ringkasan || {};
  const total = Object.values(r).reduce((a, b) => a + b, 0);
  v.innerHTML = `<div class="card anim-in-1">
    <div class="card-head"><div><h2>Arsip Data</h2><p class="muted small">Tidak tampil &amp; tidak terhitung; riwayat utuh, bisa dipulihkan.</p></div></div>
    <div class="btn-row tb-jenis" style="margin-bottom:10px">
      <button class="${!ARSIP_FILTER.jenis ? 'primary' : 'ghost'} sm" onclick="ARSIP_FILTER.jenis=''; renderArsip(document.querySelector('#appView'))">Semua (${total})</button>
      ${Object.keys(ARSIP_JENIS_LABEL).map(j => `<button class="${ARSIP_FILTER.jenis === j ? 'primary' : 'ghost'} sm" onclick="ARSIP_FILTER.jenis='${j}'; renderArsip(document.querySelector('#appView'))">${ARSIP_JENIS_LABEL[j]} (${r[j] || 0})</button>`).join('')}
    </div>
    <div class="toolbar">
      <div class="search"><input id="arsipQ" placeholder="Cari nama / nomor…" value="${esc(ARSIP_FILTER.q)}" onkeydown="if(event.key==='Enter'){ARSIP_FILTER.q=this.value; renderArsip(document.querySelector('#appView'))}"></div>
      <button class="ghost sm" onclick="ARSIP_FILTER.q=document.querySelector('#arsipQ').value; renderArsip(document.querySelector('#appView'))">Cari</button>
    </div>
    ${d.rows.length ? `<div class="table-wrap"><table><thead><tr><th>Jenis</th><th>Data</th><th>Klien</th><th>Diarsipkan</th><th>Oleh</th><th>Alasan</th><th></th></tr></thead><tbody>
      ${d.rows.map(x => `<tr><td><span class="badge slate">${esc(x.jenis_label)}</span></td><td><b>${esc(x.label)}</b></td><td>${esc(x.klien_nama || '-')}</td><td>${esc(String(x.arsip_pada || '').slice(0, 16))}</td><td>${esc(x.arsip_oleh_nama || '-')}</td><td>${esc(x.arsip_alasan || '-')}</td>
      <td><button class="primary sm" onclick="pulihkanArsip('${x.jenis}', ${x.id}, '${esc(x.label)}', 'arsip')">Pulihkan</button></td></tr>`).join('')}
    </tbody></table></div>` : emptyState('🗄', 'Belum ada data terarsip', 'Klien, penjamin, Litmas, atau assign layanan yang salah input bisa diarsipkan dari Profil Klien 360 klien.')}
  </div>`;
}


/* ---------- Audit Log v1.87 (khusus Admin TU) ---------- */
// Tracing perubahan semua user: login/logout + setiap perubahan
// data yang berhasil. Nilai sensitif tidak dicatat server.
let AUDIT_FILTER = { q: '', user_id: '', modul: '', aksi: '', dari: '', sampai: '', page: 1 };
let AUDIT_ROWS = [];
function bisaAuditLog() { return !!(ME && ME.peran === 'ADMIN_TU'); }
function auditQs() {
  const qs = new URLSearchParams();
  for (const k of ['q', 'user_id', 'modul', 'aksi', 'dari', 'sampai']) {
    if (AUDIT_FILTER[k]) qs.set(k, AUDIT_FILTER[k]);
  }
  return qs;
}
function auditAksiBadge(aksi) {
  const kelas = ['Hapus', 'Arsipkan', 'Login Gagal', 'Batalkan'].includes(aksi) ? 'danger'
    : ['Pulihkan', 'Login'].includes(aksi) ? 'info'
    : ['Logout', 'Ubah'].includes(aksi) ? 'slate' : '';
  return `<span class="badge ${kelas}">${esc(aksi)}</span>`;
}
function auditWaktu(s) {
  if (!s) return '-';
  return fmtTgl(String(s).slice(0, 10)) + ' ' + esc(String(s).slice(11, 19));
}
function auditDetail(id) {
  const r = AUDIT_ROWS.find(x => String(x.id) === String(id));
  if (!r) return;
  openModal('Detail Audit Log', `
    <dl class="kv">
      <dt>Waktu</dt><dd>${auditWaktu(r.created_at)}</dd>
      <dt>User</dt><dd><b>${esc(r.user_nama || '-')}</b> <span class="muted">${esc(r.user_peran_label || '')}</span></dd>
      <dt>Aksi</dt><dd>${auditAksiBadge(r.aksi)}</dd>
      <dt>Modul</dt><dd>${esc(r.modul)}</dd>
      <dt>Entitas</dt><dd>${esc(r.entitas_label || '-')}</dd>
      <dt>Detail</dt><dd>${esc(r.detail || '-')}</dd>
      ${r.ip ? `<dt>Alamat IP</dt><dd>${esc(r.ip)}</dd>` : ''}
      ${r.user_agent ? `<dt>Perangkat</dt><dd class="small">${esc(String(r.user_agent).slice(0, 160))}</dd>` : ''}
    </dl>`,
    '<button class="ghost" onclick="closeModal()">Tutup</button>');
}
async function renderAuditLog(v) {
  if (!bisaAuditLog()) { v.innerHTML = '<div class="alert">Menu Audit Log hanya untuk Admin TU.</div>'; return; }
  let d;
  try {
    const qs = auditQs(); qs.set('page', AUDIT_FILTER.page); qs.set('limit', 50);
    d = await api('/api/audit-log?' + qs.toString());
  } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat audit log: ${esc(e.message)}</div>`; return; }
  AUDIT_ROWS = d.rows || [];
  const r = d.ringkasan || {};
  const opsi = d.opsi || { users: [], modul: [], aksi: [] };
  const qsEkspor = auditQs().toString();
  const urlEkspor = '/api/audit-log/ekspor' + (qsEkspor ? '?' + qsEkspor : '');
  const adaFilter = ['q', 'user_id', 'modul', 'aksi', 'dari', 'sampai'].some(k => AUDIT_FILTER[k]);
  v.innerHTML = `
  <div class="grid anim-in-1" style="margin-bottom:14px">
    <div class="stat"><span>Hari Ini</span><b data-count="${r.hari_ini || 0}">0</b><div class="stat-sub">catatan perubahan</div></div>
    <div class="stat"><span>7 Hari Terakhir</span><b data-count="${r.tujuh_hari || 0}">0</b><div class="stat-sub">catatan perubahan</div></div>
    <div class="stat"><span>User Aktif</span><b data-count="${r.user_aktif_7hari || 0}">0</b><div class="stat-sub">dalam 7 hari terakhir</div></div>
    <div class="stat"><span>Total Catatan</span><b data-count="${r.total_semua || 0}">0</b><div class="stat-sub">sejak audit log aktif</div></div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><div><h2>Audit Log</h2>
      <p class="muted small" style="margin:0">Perubahan semua user, terbaru dulu. Nilai sensitif tidak dicatat.</p></div>
      <div class="btn-row noprint">
        ${tombolPreviewHTML(urlEkspor, 'Ekspor CSV', 'Audit Log (CSV)', 'ghost sm')}
        <button class="ghost sm" onclick="cetakDariElemen('auditTabel', 'Audit Log')">Cetak</button>
      </div></div>
    <div class="toolbar noprint">
      <div class="search"><input id="auditQ" placeholder="Cari user / entitas / detail…" value="${esc(AUDIT_FILTER.q)}"
        oninput="AUDIT_FILTER.q=this.value; AUDIT_FILTER.page=1; debounced('audit', () => renderAuditLog(document.querySelector('#appView')))"></div>
      <select onchange="AUDIT_FILTER.user_id=this.value; AUDIT_FILTER.page=1; renderAuditLog(document.querySelector('#appView'))">
        <option value="">Semua user</option>
        ${opsi.users.map(u => `<option value="${esc(u.id)}" ${String(AUDIT_FILTER.user_id) === String(u.id) ? 'selected' : ''}>${esc(u.nama)} (${esc(u.peran_label)})</option>`).join('')}
      </select>
      <select onchange="AUDIT_FILTER.modul=this.value; AUDIT_FILTER.page=1; renderAuditLog(document.querySelector('#appView'))">
        <option value="">Semua modul</option>
        ${opsi.modul.map(m => `<option value="${esc(m)}" ${AUDIT_FILTER.modul === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
      </select>
      <select onchange="AUDIT_FILTER.aksi=this.value; AUDIT_FILTER.page=1; renderAuditLog(document.querySelector('#appView'))">
        <option value="">Semua aksi</option>
        ${opsi.aksi.map(a => `<option value="${esc(a)}" ${AUDIT_FILTER.aksi === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
      </select>
      <input type="date" value="${esc(AUDIT_FILTER.dari)}" title="Dari tanggal"
        onchange="AUDIT_FILTER.dari=this.value; AUDIT_FILTER.page=1; renderAuditLog(document.querySelector('#appView'))">
      <input type="date" value="${esc(AUDIT_FILTER.sampai)}" title="Sampai tanggal"
        onchange="AUDIT_FILTER.sampai=this.value; AUDIT_FILTER.page=1; renderAuditLog(document.querySelector('#appView'))">
      ${adaFilter ? `<button class="ghost sm" onclick="AUDIT_FILTER={q:'',user_id:'',modul:'',aksi:'',dari:'',sampai:'',page:1}; renderAuditLog(document.querySelector('#appView'))">Reset filter</button>` : ''}
    </div>
    <div id="auditTabel">
    ${AUDIT_ROWS.length ? `<div class="table-wrap"><table><thead><tr>
      <th>Waktu</th><th>User</th><th>Aksi</th><th>Modul</th><th>Entitas</th><th>Detail</th></tr></thead><tbody>
      ${AUDIT_ROWS.map(x => `<tr class="clickable" onclick="auditDetail(${x.id})">
        <td style="white-space:nowrap">${auditWaktu(x.created_at)}</td>
        <td><b>${esc(x.user_nama || '-')}</b><div class="meta">${esc(x.user_peran_label || '')}</div></td>
        <td>${auditAksiBadge(x.aksi)}</td>
        <td>${esc(x.modul)}</td>
        <td>${esc(x.entitas_label || '-')}</td>
        <td class="small">${esc(x.detail || '-')}</td></tr>`).join('')}
      </tbody></table></div>`
      : emptyState('🧾', 'Belum ada catatan', adaFilter
        ? 'Tidak ada catatan yang cocok dengan filter. Coba ubah atau reset filter.'
        : 'Perubahan user akan tercatat di sini mulai sekarang.')}
    </div>
    <div class="btn-row noprint" style="margin-top:12px;justify-content:space-between">
      <span class="muted small">Halaman ${d.page} dari ${d.totalPages} • ${d.total} catatan</span>
      <span class="btn-row">
        <button class="ghost sm" ${d.page <= 1 ? 'disabled' : ''} onclick="AUDIT_FILTER.page=${d.page - 1}; renderAuditLog(document.querySelector('#appView'))">← Sebelumnya</button>
        <button class="ghost sm" ${d.page >= d.totalPages ? 'disabled' : ''} onclick="AUDIT_FILTER.page=${d.page + 1}; renderAuditLog(document.querySelector('#appView'))">Berikutnya →</button>
      </span>
    </div>
  </div>`;
  animateCounters(v);
}

/* ---------- Admin Fonnte v1.32 ---------- */
// Ruang pengelolaan pengingat WhatsApp: status perangkat/kuota, token
// (tersamar — nilai utuh tidak pernah sampai ke browser), pesan uji,
// log pengiriman + kirim ulang, riwayat perubahan token. Kelola hanya
// Admin TU; Kepala Bapas hanya melihat (tombol mutasi/kirim disembunyi-
// kan dan API-nya menolak). Peran lain tidak melihat menu ini.
let AF_LOG = { status: '', jenis: '', page: 1 };
const AF_JENIS_LABEL = { PENUNJUKAN: 'Penunjukan PK', DEADLINE_H3: 'Tenggat H-3', DEADLINE_H1: 'Tenggat H-1', DEADLINE_LEWAT: 'Lewat deadline', ALIH_TUGAS: 'Alih tugas', UJI: 'Pesan uji' };
function afStatusBadge(status) {
  if (status === 'TERKIRIM') return '<span class="badge">Terkirim</span>';
  if (status === 'GAGAL') return '<span class="badge danger">Gagal</span>';
  return '<span class="badge warn">Dilewati</span>';
}
async function renderAdminFonnte(v) {
  let d;
  try { d = await api('/api/admin-fonnte'); }
  catch (e) { v.innerHTML = `<div class="alert">${esc(e.message)}</div>`; return; }
  const kelola = !!d.boleh_kelola;
  const t = d.token || {};
  const sumberTeks = t.sumber === 'admin' ? 'Diisi Admin TU di halaman ini'
    : t.sumber === 'env' ? 'Dari pengaturan server'
    : 'Belum diisi';
  v.innerHTML = `
  <div class="card anim-in-1"><div class="card-head"><div><h2>Status Pengingat WhatsApp</h2>
    <p class="muted" style="margin:0">Perangkat pengirim, kuota pesan, dan masa berlaku paket.</p></div>
    <div class="btn-row">${d.fonnte_aktif ? '<span class="badge">Pengingat aktif</span>' : fonnteNonaktifBadge(0)}
    <button class="ghost sm" onclick="afMuatStatus(true)">Muat ulang status</button></div></div>
    <div id="afStatus">${skeletonSection('panel')}</div>
  </div>
  <div class="card anim-in-2"><div class="card-head"><div><h3>Token Perangkat</h3>
    <p class="muted" style="margin:0">Token menghubungkan Monalisa ke nomor WhatsApp pengirim. Nilai token tidak pernah ditampilkan utuh.</p></div></div>
    <dl class="kv">
      <dt>Keadaan</dt><dd>${t.terpasang ? `Terpasang <b>${esc(t.tersamar || '••••')}</b>` : 'Belum ada token'}</dd>
      <dt>Sumber</dt><dd>${esc(sumberTeks)}${t.sumber === 'admin' && t.diubah_oleh ? ` — terakhir diubah ${esc(t.diubah_oleh)}${t.diubah_pada ? ', ' + fmtTgl(t.diubah_pada) : ''}` : ''}</dd>
    </dl>
    ${kelola ? `
    <label>${t.sumber === 'admin' ? 'Ganti token' : 'Isi token perangkat'}</label>
    <input id="afToken" type="password" autocomplete="off" placeholder="Tempel token perangkat di sini">
    <p class="hint">Token di sini yang dipakai. Jaga cadangan data seperti kata sandi.</p>
    <div class="btn-row">
      <button class="primary" onclick="afSimpanToken()">Simpan Token</button>
      ${t.sumber === 'admin' ? '<button class="ghost" onclick="afHapusToken()">Hapus Token</button>' : ''}
    </div>` : '<p class="muted small">Anda hanya bisa melihat status dan log. Pengisian token dilakukan Admin TU.</p>'}
  </div>
  ${kelola ? `
  <div class="card anim-in-3"><div class="card-head"><div><h3>Kirim Pesan Uji</h3>
    <p class="muted" style="margin:0">Satu pesan ke nomor pilihan untuk memastikan pengiriman berjalan. Tercatat di log sebagai Pesan uji.</p></div></div>
    <label>Nomor HP tujuan</label>
    <input id="afUjiNomor" type="tel" inputmode="tel" data-no-hp placeholder="0812xxxxxxxx">
    <label>Isi pesan</label>
    <textarea id="afUjiPesan" rows="3" maxlength="1000">Pesan uji dari Monalisa — pengingat WhatsApp ${esc(INST.nama)} sudah aktif. Mohon tidak membalas pesan ini.</textarea>
    <div class="btn-row"><button class="primary" onclick="afKirimUji()">Kirim Pesan Uji</button></div>
  </div>` : ''}
  <div id="afSprint">${skeletonSection('panel')}</div>
  ${kelola ? `<div id="afEmail">${skeletonSection('panel')}</div>` : ''}
  <div class="card anim-in-3"><div class="card-head"><div><h3>Log Pengiriman</h3>
    <p class="muted" style="margin:0">Semua pengingat yang tercatat, terbaru dulu.</p></div></div>
    <div class="toolbar">
      <select id="afFilterStatus" onchange="AF_LOG.status = this.value; AF_LOG.page = 1; afMuatLog()">
        <option value="">Semua status</option>
        <option value="TERKIRIM" ${AF_LOG.status === 'TERKIRIM' ? 'selected' : ''}>Terkirim</option>
        <option value="GAGAL" ${AF_LOG.status === 'GAGAL' ? 'selected' : ''}>Gagal</option>
        <option value="DILEWATI" ${AF_LOG.status === 'DILEWATI' ? 'selected' : ''}>Dilewati</option>
      </select>
      <select id="afFilterJenis" onchange="AF_LOG.jenis = this.value; AF_LOG.page = 1; afMuatLog()">
        <option value="">Semua jenis</option>
        ${Object.entries(AF_JENIS_LABEL).map(([k, l]) => `<option value="${k}" ${AF_LOG.jenis === k ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
    </div>
    <div id="afLog">${skeletonSection('tabel')}</div>
  </div>
  <div class="card anim-in-3"><div class="card-head"><div><h3>Riwayat Perubahan Token</h3>
    <p class="muted" style="margin:0">Siapa mengubah atau menghapus token dan kapan. Nilai token tidak dicatat.</p></div></div>
    ${(d.audit || []).length ? (d.audit || []).map(a => `<div class="list-row"><div class="grow"><b>${esc(a.aksi)}</b>
      <div class="meta">${esc(a.user_nama || '—')} • ${fmtTgl(a.created_at)}${a.created_at ? ' ' + esc(String(a.created_at).slice(11, 16)) : ''}</div></div></div>`).join('')
      : '<p class="muted">Belum ada perubahan token tercatat.</p>'}
  </div>`;
  afMuatStatus(false);
  afMuatLog();
  afMuatSprint();
  if (kelola) afMuatEmail();
}
/* ---------- Draft Sprint Google Docs v1.37 (kartu di Admin Fonnte) ---------- */
// Saat PK ditunjuk, draft sprint dibuat dari template dokumen dan
// dibagikan ke email Google PK; tautannya dikirim ke WhatsApp PK.
// Alamat layanan + token rahasia diisi Admin TU di sini (token tidak
// pernah ditampilkan utuh); Kepala hanya melihat status + log.
let AF_SPRINT_LOG = { status: '', page: 1 };
const AF_SPRINT_JENIS_LABEL = { PENUNJUKAN: 'Penunjukan PK', ALIH_TUGAS: 'Alih tugas', CALLBACK: 'Kiriman balik', KIRIM_ULANG: 'Kirim ulang' };
function afWaSprintTeks(wa) {
  if (!wa) return '';
  if (wa === 'terkirim') return 'WhatsApp link draft terkirim';
  if (wa.startsWith('gagal')) return 'WhatsApp link draft gagal terkirim';
  return 'WhatsApp link draft dilewati';
}
async function afMuatSprint() {
  const el = document.getElementById('afSprint');
  if (!el) return;
  let d;
  try { d = await api('/api/admin-sprint'); }
  catch (e) { el.innerHTML = ''; return; }
  const kelola = !!d.boleh_kelola;
  const sp = d.sprint || {};
  const tk = sp.token || {};
  el.innerHTML = `
  <div class="card anim-in-3"><div class="card-head"><div><h3>Draft Sprint Google Docs</h3>
    <p class="muted" style="margin:0">PK ditunjuk → draft Sprint Google Docs dibagikan ke email PK, tautannya ke WhatsApp PK. Belum diatur: sprint lokal tetap dibuat.</p></div>
    <div class="btn-row">${sp.terkonfigurasi ? '<span class="badge">Sprint otomatis aktif</span>' : '<span class="badge warn">Belum diatur</span>'}</div></div>
    <dl class="kv">
      <dt>Alamat layanan</dt><dd>${sp.url ? esc(sp.url) : 'Belum diisi'}</dd>
      <dt>Token rahasia</dt><dd>${tk.terpasang ? `Terpasang <b>${esc(tk.tersamar || '••••')}</b>` : 'Belum diisi'}${sp.diubah_oleh ? ` — terakhir diubah ${esc(sp.diubah_oleh)}${sp.diubah_pada ? ', ' + fmtTgl(sp.diubah_pada) : ''}` : ''}</dd>
    </dl>
    ${kelola ? `
    <label>Alamat layanan sprint (URL Web App)</label>
    <input id="afSprintUrl" placeholder="Tempel alamat hasil deploy di sini" value="${esc(sp.url || '')}">
    <label>Token rahasia</label>
    <input id="afSprintToken" type="password" autocomplete="off" placeholder="${tk.terpasang ? 'Kosongkan bila tidak diganti' : 'Tempel token rahasia di sini'}">
    <p class="hint">Token sama dengan backend, tidak tampil utuh. Jaga cadangan data seperti kata sandi.</p>
    <div class="btn-row">
      <button class="primary" onclick="afSimpanSprint()">Simpan Pengaturan Sprint</button>
      ${sp.terkonfigurasi || sp.url || tk.terpasang ? '<button class="ghost" onclick="afHapusSprint()">Hapus Pengaturan</button>' : ''}
    </div>` : '<p class="muted small">Anda hanya bisa melihat status dan log. Pengaturan dilakukan Admin TU.</p>'}
  </div>
  <div class="card anim-in-3"><div class="card-head"><div><h3>Log Draft Sprint</h3>
    <p class="muted" style="margin:0">Hasil pembuatan draft sprint tiap penunjukan PK, terbaru dulu.</p></div></div>
    <div class="toolbar">
      <select id="afSprintFilterStatus" onchange="AF_SPRINT_LOG.status = this.value; AF_SPRINT_LOG.page = 1; afMuatSprintLog()">
        <option value="">Semua status</option>
        <option value="TERKIRIM" ${AF_SPRINT_LOG.status === 'TERKIRIM' ? 'selected' : ''}>Terkirim</option>
        <option value="GAGAL" ${AF_SPRINT_LOG.status === 'GAGAL' ? 'selected' : ''}>Gagal</option>
        <option value="DILEWATI" ${AF_SPRINT_LOG.status === 'DILEWATI' ? 'selected' : ''}>Dilewati</option>
      </select>
    </div>
    <div id="afSprintLog">${skeletonSection('tabel')}</div>
  </div>
  ${(d.audit || []).length ? `<div class="card anim-in-3"><div class="card-head"><div><h3>Riwayat Pengaturan Sprint</h3>
    <p class="muted" style="margin:0">Siapa mengubah pengaturan sprint dan kapan. Nilai token tidak dicatat.</p></div></div>
    ${(d.audit || []).map(a => `<div class="list-row"><div class="grow"><b>${esc(a.aksi)}</b>
      <div class="meta">${esc(a.user_nama || '—')} • ${fmtTgl(a.created_at)}${a.created_at ? ' ' + esc(String(a.created_at).slice(11, 16)) : ''}</div></div></div>`).join('')}
  </div>` : ''}`;
  afMuatSprintLog();
}
async function afSimpanSprint() {
  const url = ((document.getElementById('afSprintUrl') || {}).value || '').trim();
  const token = ((document.getElementById('afSprintToken') || {}).value || '').trim();
  if (!url && !token) { toast('Isi alamat layanan sprint dan token rahasia dulu.', 'err'); return; }
  const body = {};
  if (url) body.url = url;
  if (token) body.token = token;
  try {
    await api('/api/admin-sprint/pengaturan', { method: 'PUT', body: JSON.stringify(body) });
    toast('Pengaturan sprint tersimpan.');
    show('admin-fonnte');
  } catch (e) { toast(e.message, 'err'); }
}
function afHapusSprint() {
  confirmModal('Hapus pengaturan sprint?', 'Alamat layanan dan token rahasia integrasi sprint akan dihapus. Draft sprint otomatis berhenti dibuat; sprint di Monalisa tetap berjalan seperti biasa.', 'Hapus Pengaturan', async () => {
    try {
      await api('/api/admin-sprint/pengaturan', { method: 'DELETE' });
      toast('Pengaturan sprint dihapus.');
      show('admin-fonnte');
    } catch (e) { toast(e.message, 'err'); }
  });
}
async function afMuatSprintLog() {
  const el = document.getElementById('afSprintLog');
  if (!el) return;
  const q = new URLSearchParams({ page: String(AF_SPRINT_LOG.page), limit: '20' });
  if (AF_SPRINT_LOG.status) q.set('status', AF_SPRINT_LOG.status);
  try {
    const d = await api('/api/admin-sprint/log?' + q.toString());
    const rows = d.rows || [];
    if (!rows.length) { el.innerHTML = '<p class="muted">Belum ada catatan draft sprint untuk filter ini.</p>'; return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Jenis</th><th>Tujuan</th><th>Status</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr>
        <td>${fmtTgl(r.created_at)}${r.created_at ? '<br><span class="muted small">' + esc(String(r.created_at).slice(11, 16)) + '</span>' : ''}</td>
        <td>${esc(AF_SPRINT_JENIS_LABEL[r.jenis] || r.jenis)}${r.klien_nama ? `<br><span class="muted small">${esc(r.klien_nama)}${r.litmas_no ? ' • ' + esc(r.litmas_no) : ''}</span>` : ''}</td>
        <td>${r.pk_nama ? esc(r.pk_nama) : '<span class="muted">—</span>'}${r.sprint_url ? `<br><a href="${esc(r.sprint_url)}" target="_blank" rel="noopener">Surat Perintah (Sprint)</a>` : ''}</td>
        <td>${afStatusBadge(r.status)}${r.alasan ? `<br><span class="muted small">${esc(r.alasan)}</span>` : ''}${r.wa_status ? `<br><span class="muted small">${esc(afWaSprintTeks(r.wa_status))}</span>` : ''}</td>
        <td class="actions">${r.bisa_kirim_ulang ? `<button class="primary sm" onclick="afKirimUlangSprint(${r.id})">Kirim ulang</button>` : ''}</td>
      </tr>`).join('')}
      </tbody></table></div>
      <div class="btn-row" style="margin-top:12px">
        <button class="ghost sm" ${d.page <= 1 ? 'disabled' : ''} onclick="AF_SPRINT_LOG.page--; afMuatSprintLog()">← Sebelumnya</button>
        <span class="muted small">Halaman ${d.page} dari ${d.totalPages} • ${d.total} catatan</span>
        <button class="ghost sm" ${d.page >= d.totalPages ? 'disabled' : ''} onclick="AF_SPRINT_LOG.page++; afMuatSprintLog()">Berikutnya →</button>
      </div>`;
  } catch (e) {
    el.innerHTML = `<div class="alert">${esc(e.message)}</div>`;
  }
}
async function afKirimUlangSprint(id) {
  try {
    const d = await api('/api/admin-sprint/log/' + id + '/kirim-ulang', { method: 'POST', body: JSON.stringify({}) });
    if (d.status === 'TERKIRIM') toast('Draft sprint dibuat dan dibagikan ke PK.');
    else toast('Draft sprint belum dibuat' + (d.alasan ? ' — ' + d.alasan : '') + '.', 'err');
    AF_SPRINT_LOG.page = 1;
    afMuatSprintLog();
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Email otomatis Resend v2.30 (kartu Admin, Admin TU saja) ---------- */
async function afMuatEmail() {
  const el = document.getElementById('afEmail');
  if (!el) return;
  let d;
  try { d = await api('/api/admin-email'); }
  catch (e) { el.innerHTML = ''; return; }
  const em = d.email || {};
  const tk = em.api_key || {};
  el.innerHTML = `
  <div class="card anim-in-3"><div class="card-head"><div><h3>Email Otomatis</h3>
    <p class="muted" style="margin:0">PK ditunjuk → email penunjukan dari alamat domain sendiri, mendampingi WhatsApp. Belum diatur: penunjukan tetap berjalan seperti biasa.</p></div>
    <div class="btn-row">${em.aktif ? '<span class="badge">Email aktif</span>' : '<span class="badge warn">Belum aktif</span>'}</div></div>
    <dl class="kv">
      <dt>API key</dt><dd>${tk.terpasang ? `Terpasang <b>${esc(tk.tersamar || '••••')}</b>` : 'Belum diisi'}${em.diubah_oleh ? ` — terakhir diubah ${esc(em.diubah_oleh)}${em.diubah_pada ? ', ' + fmtTgl(em.diubah_pada) : ''}` : ''}</dd>
      <dt>Pengirim</dt><dd>${esc(em.nama_pengirim || '')} &lt;${esc(em.pengirim || '')}&gt;</dd>
    </dl>
    <label>API key Resend</label>
    <input id="afEmailKey" type="password" autocomplete="off" placeholder="${tk.terpasang ? 'Kosongkan bila tidak diganti' : 'Tempel API key Resend di sini'}">
    <label>Alamat pengirim</label>
    <input id="afEmailPengirim" type="email" placeholder="monalisa@elbar.my.id" value="${esc(em.pengirim || '')}">
    <label>Nama pengirim</label>
    <input id="afEmailNama" placeholder="Monalisa Bapas Jakarta Barat" value="${esc(em.nama_pengirim || '')}">
    <label class="chk"><input id="afEmailAktif" type="checkbox" ${em.saklar_aktif ? 'checked' : ''}> Email otomatis aktif</label>
    <p class="hint">Domain pengirim harus sudah terverifikasi di Resend. API key tidak tampil utuh; jaga cadangan data seperti kata sandi.</p>
    <div class="btn-row">
      <button class="primary" onclick="afSimpanEmail()">Simpan Pengaturan Email</button>
      ${tk.terpasang ? '<button class="ghost" onclick="afHapusEmailKey()">Hapus API Key</button>' : ''}
    </div>
    <label>Alamat email tujuan uji</label>
    <input id="afEmailUji" type="email" placeholder="nama@contoh.com">
    <div class="btn-row"><button class="primary" onclick="afKirimEmailUji()">Kirim Email Uji</button></div>
    <div id="afEmailLog" style="margin-top:12px">${skeletonSection('tabel')}</div>
  </div>`;
  afMuatEmailLog();
}
async function afSimpanEmail() {
  const key = ((document.getElementById('afEmailKey') || {}).value || '').trim();
  const body = {
    pengirim: ((document.getElementById('afEmailPengirim') || {}).value || '').trim(),
    nama_pengirim: ((document.getElementById('afEmailNama') || {}).value || '').trim(),
    aktif: !!((document.getElementById('afEmailAktif') || {}).checked),
  };
  if (key) body.api_key = key;
  try {
    await api('/api/admin-email/pengaturan', { method: 'PUT', body: JSON.stringify(body) });
    toast('Pengaturan email tersimpan.');
    show('admin-fonnte');
  } catch (e) { toast(e.message, 'err'); }
}
function afHapusEmailKey() {
  confirmModal('Hapus API key email?', 'Email otomatis berhenti terkirim sampai API key diisi lagi. Penunjukan PK dan WhatsApp tetap berjalan seperti biasa.', 'Hapus API Key', async () => {
    try {
      await api('/api/admin-email/api-key', { method: 'DELETE' });
      toast('API key email dihapus.');
      show('admin-fonnte');
    } catch (e) { toast(e.message, 'err'); }
  });
}
async function afKirimEmailUji() {
  const email = ((document.getElementById('afEmailUji') || {}).value || '').trim();
  if (!email) { toast('Isi alamat email tujuan uji dulu.', 'err'); return; }
  try {
    const d = await api('/api/admin-email/uji', { method: 'POST', body: JSON.stringify({ email }) });
    if (d.status === 'TERKIRIM') toast('Email uji terkirim ke ' + d.tujuan + '.');
    else toast('Email uji belum terkirim' + (d.alasan ? ' — ' + d.alasan : '') + '.', 'err');
    afMuatEmailLog();
  } catch (e) { toast(e.message, 'err'); }
}
async function afMuatEmailLog() {
  const el = document.getElementById('afEmailLog');
  if (!el) return;
  try {
    const d = await api('/api/admin-email/log?limit=10');
    const rows = d.rows || [];
    if (!rows.length) { el.innerHTML = '<p class="muted">Belum ada catatan pengiriman email.</p>'; return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Jenis</th><th>Tujuan</th><th>Status</th></tr></thead><tbody>
      ${rows.map(r => `<tr>
        <td>${fmtTgl(r.created_at)}${r.created_at ? '<br><span class="muted small">' + esc(String(r.created_at).slice(11, 16)) + '</span>' : ''}</td>
        <td>${esc(AF_JENIS_LABEL[r.jenis] || r.jenis)}</td>
        <td>${r.pk_nama ? esc(r.pk_nama) + '<br>' : ''}<span class="muted small">${esc(r.tujuan || '—')}</span></td>
        <td>${afStatusBadge(r.status)}${r.alasan && r.status !== 'TERKIRIM' ? `<br><span class="muted small">${esc(r.alasan)}</span>` : ''}</td>
      </tr>`).join('')}
      </tbody></table></div>`;
  } catch (e) {
    el.innerHTML = `<div class="alert">${esc(e.message)}</div>`;
  }
}
async function afMuatStatus(segar) {
  const el = document.getElementById('afStatus');
  if (!el) return;
  try {
    const s = await api('/api/admin-fonnte/status' + (segar ? '?segar=1' : ''));
    if (s.keadaan === 'belum_aktif') {
      el.innerHTML = `<p>${fonnteNonaktifBadge(0)}</p><p class="muted" style="margin:0">${esc(s.pesan || 'Pengingat WhatsApp belum aktif — token belum diisi.')}</p>`;
      return;
    }
    const badge = s.keadaan === 'terhubung' ? '<span class="badge">Perangkat terhubung</span>'
      : s.keadaan === 'tidak_terhubung' ? '<span class="badge danger">Perangkat tidak terhubung</span>'
      : '<span class="badge warn">Status tidak terbaca</span>';
    el.innerHTML = `<p>${badge}</p>
    <dl class="kv">
      ${s.perangkat ? `<dt>Nomor pengirim</dt><dd>${esc(s.perangkat)}${s.nama_perangkat ? ' — ' + esc(s.nama_perangkat) : ''}</dd>` : ''}
      ${s.paket ? `<dt>Paket</dt><dd>${esc(s.paket)}</dd>` : ''}
      ${s.kuota !== null && s.kuota !== undefined ? `<dt>Sisa kuota</dt><dd>${esc(s.kuota)} pesan</dd>` : ''}
      ${s.total_pesan !== null && s.total_pesan !== undefined ? `<dt>Total pesan diminta</dt><dd>${esc(s.total_pesan)}</dd>` : ''}
      ${s.kedaluwarsa ? `<dt>Berlaku sampai</dt><dd>${esc(s.kedaluwarsa)}</dd>` : ''}
    </dl>
    ${s.pesan ? `<p class="muted" style="margin:0">${esc(s.pesan)}</p>` : ''}`;
  } catch (e) {
    el.innerHTML = `<p class="muted" style="margin:0">Status perangkat tidak bisa dibaca saat ini — coba lagi sebentar lagi.</p>`;
  }
}
async function afSimpanToken() {
  const inp = document.getElementById('afToken');
  const token = inp ? inp.value.trim() : '';
  if (!token) { toast('Tempel token perangkat dulu.', 'err'); return; }
  try {
    await api('/api/admin-fonnte/token', { method: 'PUT', body: JSON.stringify({ token }) });
    if (inp) inp.value = '';
    toast('Token tersimpan — pengingat WhatsApp aktif.');
    show('admin-fonnte');
  } catch (e) { toast(e.message, 'err'); }
}
function afHapusToken() {
  confirmModal('Hapus token?', 'Token yang diisi di halaman ini akan dihapus. Bila server punya token cadangan, token cadangan itu yang dipakai; bila tidak, pengingat WhatsApp menjadi belum aktif.', 'Hapus Token', async () => {
    try {
      const d = await api('/api/admin-fonnte/token', { method: 'DELETE' });
      toast(d.fonnte_aktif ? 'Token dihapus — token cadangan server yang dipakai.' : 'Token dihapus — pengingat WhatsApp belum aktif.');
      show('admin-fonnte');
    } catch (e) { toast(e.message, 'err'); }
  });
}
async function afKirimUji() {
  const nomor = (document.getElementById('afUjiNomor') || {}).value || '';
  const pesan = (document.getElementById('afUjiPesan') || {}).value || '';
  try {
    const d = await api('/api/admin-fonnte/uji', { method: 'POST', body: JSON.stringify({ nomor, pesan }) });
    if (d.status === 'TERKIRIM') toast('Pesan uji terkirim ke ' + d.target + '.');
    else toast('Pesan uji belum terkirim' + (d.alasan ? ' — ' + d.alasan : '') + '.', 'err');
    AF_LOG.page = 1;
    afMuatLog();
  } catch (e) { toast(e.message, 'err'); }
}
async function afMuatLog() {
  const el = document.getElementById('afLog');
  if (!el) return;
  const q = new URLSearchParams({ page: String(AF_LOG.page), limit: '20' });
  if (AF_LOG.status) q.set('status', AF_LOG.status);
  if (AF_LOG.jenis) q.set('jenis', AF_LOG.jenis);
  try {
    const d = await api('/api/admin-fonnte/log?' + q.toString());
    const rows = d.rows || [];
    if (!rows.length) { el.innerHTML = '<p class="muted">Tidak ada catatan pengiriman untuk filter ini.</p>'; return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Jenis</th><th>Tujuan</th><th>Status</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr>
        <td>${fmtTgl(r.created_at)}${r.created_at ? '<br><span class="muted small">' + esc(String(r.created_at).slice(11, 16)) + '</span>' : ''}</td>
        <td>${esc(AF_JENIS_LABEL[r.jenis] || r.jenis)}${r.klien_nama ? `<br><span class="muted small">${esc(r.klien_nama)}${r.litmas_no ? ' • ' + esc(r.litmas_no) : ''}</span>` : ''}</td>
        <td>${r.pk_nama ? esc(r.pk_nama) + '<br>' : ''}<span class="muted small">${esc(r.target || '—')}</span></td>
        <td>${afStatusBadge(r.status)}${r.alasan && r.status !== 'TERKIRIM' ? `<br><span class="muted small">${esc(r.alasan)}</span>` : ''}</td>
        <td class="actions">${r.bisa_kirim_ulang ? `<button class="primary sm" onclick="afKirimUlang(${r.id})">Kirim ulang</button>` : ''}</td>
      </tr>`).join('')}
      </tbody></table></div>
      <div class="btn-row" style="margin-top:12px">
        <button class="ghost sm" ${d.page <= 1 ? 'disabled' : ''} onclick="AF_LOG.page--; afMuatLog()">← Sebelumnya</button>
        <span class="muted small">Halaman ${d.page} dari ${d.totalPages} • ${d.total} catatan</span>
        <button class="ghost sm" ${d.page >= d.totalPages ? 'disabled' : ''} onclick="AF_LOG.page++; afMuatLog()">Berikutnya →</button>
      </div>`;
  } catch (e) {
    el.innerHTML = `<div class="alert">${esc(e.message)}</div>`;
  }
}
async function afKirimUlang(id) {
  try {
    const d = await api('/api/admin-fonnte/log/' + id + '/kirim-ulang', { method: 'POST', body: JSON.stringify({}) });
    if (d.status === 'TERKIRIM') toast('Pengingat terkirim.');
    else toast('Pengingat belum terkirim' + (d.alasan ? ' — ' + d.alasan : '') + '.', 'err');
    afMuatLog();
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Manajemen User ---------- */
const PERAN_INFO = {
  KEPALA: { label: 'Kepala Bapas', desc: 'Pimpinan Bapas — memutus Sidang TPP, menandatangani surat, melihat semua data.' },
  KASI: { label: 'Kasi Bimbingan Klien', desc: 'Mengawasi Litmas, sidang & bimbingan satu seksi (Dewasa/Anak).' },
  KASUBSI_REGISTRASI: { label: 'Kasubsi Registrasi', desc: 'Menerima & memverifikasi registrasi klien baru.' },
  KASUBSI_BIMKEMAS: { label: 'Kasubsi Bimbingan Klien', desc: 'Pembimbingan, pengawasan, izin & kelompok layanan.' },
  KASUBSI_BIMKER: { label: 'Kasubsi Bimbingan Kerja', desc: 'Asesmen kerja, program & penempatan mitra kerja sosial.' },
  PK: { label: 'Pembimbing Kemasyarakatan (PK)', desc: 'Membuat Litmas, mendampingi & membimbing klien — hanya melihat beban kasus sendiri.' },
  ADMIN_TU: { label: 'Admin TU', desc: 'Mengelola user, data referensi & hak akses. Satu-satunya yang boleh mengubah hak akses.' },
};
const PERAN_BADGE = { KEPALA: 'gold', KASI: 'info', KASUBSI_REGISTRASI: 'violet', KASUBSI_BIMKEMAS: 'violet', KASUBSI_BIMKER: 'violet', PK: '', ADMIN_TU: 'danger' };
let USERS_ALL = [];
let USERS_FILTER = { q: '', peran: '', seksi: '' };
function peranBadge(u) {
  const cls = PERAN_BADGE[u.peran] ? ' ' + PERAN_BADGE[u.peran] : '';
  return `<span class="badge${cls}" title="${esc((PERAN_INFO[u.peran] || {}).desc || '')}">${esc(u.peran_label || u.peran)}</span>`;
}

// v1.48 — referensi isian pegawai: dropdown pilihan baku, teks bebas
// tetap boleh bila nilai pegawai tidak ada di daftar (datalist).
const REF_PANGKAT_GOLONGAN = ['Juru Muda (I/a)','Juru Muda Tingkat I (I/b)','Juru (I/c)','Juru Tingkat I (I/d)','Pengatur Muda (II/a)','Pengatur Muda Tingkat I (II/b)','Pengatur (II/c)','Pengatur Tingkat I (II/d)','Penata Muda (III/a)','Penata Muda Tingkat I (III/b)','Penata (III/c)','Penata Tingkat I (III/d)','Pembina (IV/a)','Pembina Tingkat I (IV/b)','Pembina Utama Muda (IV/c)','Pembina Utama Madya (IV/d)','Pembina Utama (IV/e)'];
const REF_JABATAN_PEGAWAI = ['Kepala Bapas','Kepala Subbagian Tata Usaha','Kepala Seksi Bimbingan Klien Dewasa','Kepala Seksi Bimbingan Klien Anak','Kepala Subseksi Bimbingan Kemasyarakatan','Kepala Subseksi Registrasi','Kepala Subseksi Bimbingan Kerja','Pembimbing Kemasyarakatan Ahli Pertama','Pembimbing Kemasyarakatan Ahli Muda','Pembimbing Kemasyarakatan Ahli Madya','Pembimbing Kemasyarakatan Ahli Utama','Asisten Pembimbing Kemasyarakatan','Staf Tata Usaha','Staf Registrasi','Staf Bimbingan Kemasyarakatan','Staf Bimbingan Kerja'];
const REF_BAGIAN_PEGAWAI = ['Tata Usaha','Bimbingan Klien Dewasa','Bimbingan Klien Anak','Registrasi Dewasa','Registrasi Anak','Bimbingan Kemasyarakatan Dewasa','Bimbingan Kemasyarakatan Anak','Bimbingan Kerja Dewasa','Bimbingan Kerja Anak'];
const datalistPegawaiHTML = () => `<datalist id="dl-pangkat">${REF_PANGKAT_GOLONGAN.map(x => `<option value="${x}">`).join('')}</datalist><datalist id="dl-jabatan-pegawai">${REF_JABATAN_PEGAWAI.map(x => `<option value="${x}">`).join('')}</datalist><datalist id="dl-bagian">${REF_BAGIAN_PEGAWAI.map(x => `<option value="${x}">`).join('')}</datalist>`;
function userBisaUbah() { return !!(ME && ME.peran === 'ADMIN_TU'); } // v1.47 Kepala hanya melihat daftar user
async function renderUsers(v) {
  try { USERS_ALL = await api('/api/users'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat user: ${esc(e.message)}</div>`; return; }
  USERS_FILTER = { q: '', peran: '', seksi: '' };
  const bisaUbah = userBisaUbah();
  v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><div><h2>Manajemen User</h2>
    <p class="muted" style="margin:0">${USERS_ALL.length} akun • password baru wajib diganti saat login pertama • nonaktif tidak bisa login • user baru wajib NIP.</p></div></div>
  <div class="toolbar">
    <div class="search"><input id="uQ" placeholder="Cari nama, username, NIP, jabatan…" oninput="debounced('users-q', () => { USERS_FILTER.q = document.getElementById('uQ').value; renderUsersList(); }, 300)"></div>
    <select id="uFPeran" onchange="USERS_FILTER.peran = this.value; renderUsersList()"><option value="">Semua peran</option>${Object.entries(PERAN_INFO).map(([k, x]) => `<option value="${k}">${x.label}</option>`).join('')}</select>
    <select id="uFSeksi" onchange="USERS_FILTER.seksi = this.value; renderUsersList()"><option value="">Semua seksi</option><option value="UMUM">Umum / Tata Usaha</option><option value="BKD">Seksi Bimbingan Klien Dewasa</option><option value="BKA">Seksi Bimbingan Klien Anak</option></select>
  </div>
  <div id="usersList"></div></div>
  ${bisaUbah ? `<p style="margin-top:14px"><button class="primary" onclick="openTambahUserModal()">+ Tambah User</button></p>` : '<p class="muted small">Anda bisa melihat daftar user, tetapi tidak bisa mengubahnya (Hak Akses: Manajemen User — Ubah).</p>'}`;
  renderUsersList();
}
function renderUsersList() {
  const box = $('#usersList'); if (!box) return;
  const q = (USERS_FILTER.q || '').trim().toLowerCase();
  const rows = USERS_ALL.filter(u => (!q || u.nama.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || (u.nip || '').toLowerCase().includes(q) || ((u.jabatan || '') + ' ' + (u.jabatan_fungsional_label || '')).toLowerCase().includes(q) || (u.bagian || '').toLowerCase().includes(q) || (u.pangkat_golongan || '').toLowerCase().includes(q) || (u.email_google || '').toLowerCase().includes(q)) && (!USERS_FILTER.peran || u.peran === USERS_FILTER.peran) && (!USERS_FILTER.seksi || u.seksi === USERS_FILTER.seksi));
  const bisaUbah = userBisaUbah();
  const saya = ME ? ME.id : null;
  if (!rows.length) { box.innerHTML = '<p class="muted">Tidak ada user yang cocok dengan filter.</p>'; return; }
  box.innerHTML = `<div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>User</th><th>NIP</th><th>Pangkat/Golongan</th><th>Jabatan</th><th>Unit Kerja</th><th>Peran (Hak Akses)</th><th>Fungsi Tugas</th><th>Seksi</th><th>Status</th>${bisaUbah ? '<th></th>' : ''}</tr></thead><tbody>
  ${rows.map(u => `<tr><td><div class="cell-name">${u.id === saya && ME && ME.foto_url ? `<img class="avatar sm avatar-foto" src="${esc(ME.foto_url)}" alt="Foto ${esc(u.nama)}">` : `<div class="avatar sm ${avClass(u.nama)}">${initials(u.nama)}</div>`}<div><b>${esc(u.nama)}</b><span>@${esc(u.username)}${u.no_telp ? ' • ' + esc(u.no_telp) : ''}${u.email ? ' • ' + esc(u.email) : ''}${u.email_google ? ' • ' + esc(u.email_google) : ''}</span></div></div></td>
    <td>${u.nip ? esc(u.nip) : '<span class="badge warn">Belum diisi</span>'}</td>
    <td>${u.pangkat_golongan ? esc(u.pangkat_golongan) : '<span class="muted">—</span>'}</td>
    <td>${u.jabatan ? esc(u.jabatan) : '<span class="muted">—</span>'}</td>
    <td>${u.bagian ? esc(u.bagian) : '<span class="muted">—</span>'}</td>
    <td>${peranBadge(u)}</td><td><div class="info-chips" style="margin-top:0">${(u.fungsi || []).map(fungsiChipHTML).join('') || '<span class="muted small">—</span>'}</div></td><td>${esc(seksiLabel(u.seksi))}</td>
    <td>${u.aktif ? '<span class="badge"><span class="dot"></span>Aktif</span>' : '<span class="badge danger">Nonaktif</span>'} ${u.must_change_password ? '<span class="badge warn">Wajib ganti password</span>' : ''}</td>
    ${bisaUbah ? `<td style="white-space:nowrap">
      <button class="ghost sm" onclick="openUserEditor(${u.id})">Ubah</button>
      ${can(['ADMIN_TU']) ? `<button class="ghost sm" onclick="openAturFungsiModal(${u.id})">Atur Fungsi Tugas</button>` : ''}
      <button class="ghost sm" onclick="openResetPwModal(${u.id},'${esc(u.username)}')">Reset password</button>
      ${u.id === saya ? '' : `<button class="${u.aktif ? 'danger' : 'primary'} sm" onclick="askToggleAktif(${u.id}, ${u.aktif ? 0 : 1}, '${esc(u.nama)}')">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
    </td>` : ''}</tr>`).join('')}
  </tbody></table></div>
  <p class="muted small" style="margin:8px 0 0">Menampilkan ${rows.length} dari ${USERS_ALL.length} akun.</p>`;
}
function peranDipilih(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : null;
}

// v1.54 — form tambah dan ubah user SATU modal yang sama: field,
// label, dan simpanannya satu sumber (tidak ditulis dua kali).
// Istilah tegas: Jabatan Struktural (jabatan pegawai), Jenjang PK
// (khusus PK, menentukan pemeriksa anev), Seksi ditulis lengkap,
// Unit Kerja (bukan "Bagian" yang bertabrakan dengan Bagian
// Registrasi sebagai unit kewenangan), Hak Akses (matriks menu
// per peran) beda dari Fungsi Tugas (tugas tambahan per user).
const SEKSI_LABEL = { UMUM: 'Umum / Tata Usaha', BKD: 'Seksi Bimbingan Klien Dewasa', BKA: 'Seksi Bimbingan Klien Anak' };
function seksiLabel(kode) { return SEKSI_LABEL[kode] || kode || '-'; }
function userFormModalHTML(u) {
  const baru = !u;
  const saya = u && ME && ME.id === u.id;
  const adminAktif = USERS_ALL.filter(x => x.peran === 'ADMIN_TU' && x.aktif).length;
  const satuSatunyaAdmin = u && u.peran === 'ADMIN_TU' && u.aktif && adminAktif <= 1;
  const kunciPeran = !!(saya || satuSatunyaAdmin);
  const peranAwal = u ? u.peran : 'PK';
  return `<div id="uMsg"></div>${datalistPegawaiHTML()}
    <div class="form-grid">
      ${baru ? `<div><label>Username <span class="req">*</span></label><input id="uUser" placeholder="cth: pk_baru"></div>
      <div><label>Password awal <span class="req">*</span></label><input id="uPass" type="password" placeholder="Min. 6 karakter"></div>` : ''}
      <div><label>Nama <span class="req">*</span></label><input id="uNama" value="${esc(u ? u.nama : '')}" placeholder="Nama lengkap"></div>
      <div><label>NIP ${baru ? '<span class="req">*</span>' : ''}</label><input id="uNip" value="${esc(u ? (u.nip || '') : '')}" placeholder="${baru ? 'cth: 199001012015011001' : 'Kosong = belum diisi (login pakai Username dulu)'}"></div>
      <div><label>Pangkat/Golongan</label><input id="uPangkat" list="dl-pangkat" value="${esc(u ? (u.pangkat_golongan || '') : '')}" placeholder="Pilih atau ketik — cth: Penata (III/c)"></div>
      <div><label>Jabatan Struktural</label><input id="uJabatanTxt" list="dl-jabatan-pegawai" value="${esc(u ? (u.jabatan || '') : '')}" placeholder="Pilih atau ketik jabatan struktural"></div>
      <div><label>Unit Kerja</label><input id="uBagian" list="dl-bagian" value="${esc(u ? (u.bagian || '') : '')}" placeholder="Pilih atau ketik unit kerja"></div>
      <div><label>No. HP (WhatsApp)</label><input id="uNoTelp" type="tel" inputmode="tel" data-no-hp value="${esc(u ? (u.no_telp || '') : '')}" placeholder="cth: 0812xxxxxxxx"></div>
      <div><label>Email Google</label><input id="uEmailGoogle" value="${esc(u ? (u.email_google || '') : '')}" placeholder="cth: nama@gmail.com"></div>
      <div><label>Seksi</label><select id="uSeksi">${['UMUM', 'BKD', 'BKA'].map(x => `<option value="${x}" ${(u ? u.seksi : 'UMUM') === x ? 'selected' : ''}>${SEKSI_LABEL[x]}</option>`).join('')}</select></div>
      <div><label>Jenjang PK (khusus PK)</label><select id="uJabatan"><option value="">— Pembimbing Kemasyarakatan Ahli Pertama (bawaan) —</option>${['PK_PERTAMA', 'PK_MUDA', 'PK_MADYA', 'PK_UTAMA'].map(j => `<option value="${j}" ${u && u.jabatan_fungsional === j ? 'selected' : ''}>${JABATAN_LABEL_FE[j]}</option>`).join('')}</select></div>
      ${baru ? '' : `<div><label>Status</label><select id="uAktif"><option value="1" ${u.aktif ? 'selected' : ''}>Aktif</option><option value="0" ${!u.aktif ? 'selected' : ''} ${kunciPeran ? 'disabled' : ''}>Nonaktif</option></select></div>`}
    </div>
    <p class="hint">Peran PK: jabatan otomatis mengikuti Jenjang PK. HP untuk WhatsApp, email Google untuk draft sprint.</p>
    <label style="margin-top:10px">Peran (Hak Akses menu) <span class="req">*</span></label>
    <div class="role-grid">${Object.entries(PERAN_INFO).map(([k, x]) => `<label class="role-card${kunciPeran ? ' disabled' : ''}"><input type="radio" name="uPeran" value="${k}" ${peranAwal === k ? 'checked' : ''} ${kunciPeran ? 'disabled' : ''}><b>${x.label}</b><span>${x.desc}</span></label>`).join('')}</div>
    ${kunciPeran ? '<p class="hint">Peran dan status tidak bisa diubah di sini: ' + (saya ? 'ini akun Anda sendiri.' : 'ini satu-satunya Admin TU aktif — tambah Admin TU lain dulu.') + '</p>' : ''}
    <p class="hint">Peran menentukan Hak Akses menu. Fungsi Tugas (tugas tambahan per user) diatur terpisah lewat tombol Atur Fungsi Tugas.</p>`;
}
function openUserFormModal(id) {
  if (!userBisaUbah()) { toast('Hanya Admin TU yang bisa mengelola user.', 'err'); return; }
  const u = id ? USERS_ALL.find(x => x.id === id) : null;
  if (id && !u) { toast('User tidak ditemukan.', 'err'); return; }
  openModal(u ? 'Ubah User — @' + u.username : 'Tambah User',
    `<form id="userForm" onsubmit="event.preventDefault(); simpanUserForm(${u ? u.id : 'null'})">${userFormModalHTML(u)}</form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('userForm').requestSubmit()">${u ? 'Simpan' : 'Simpan User'}</button>`);
}
function openTambahUserModal() { openUserFormModal(null); }
function openUserEditor(id) { openUserFormModal(id); }
async function simpanUserForm(id) {
  const u = id ? USERS_ALL.find(x => x.id === id) : null;
  const nama = $('#uNama').value.trim();
  const nip = $('#uNip').value.trim();
  const peran = peranDipilih('uPeran') || (u && u.peran);
  const seksi = $('#uSeksi').value;
  const jabatan = peran === 'PK' ? ($('#uJabatan').value || null) : null;
  const pangkat_golongan = $('#uPangkat').value.trim() || null;
  const jabatanTxt = $('#uJabatanTxt').value.trim() || null;
  const bagian = $('#uBagian').value.trim() || null;
  const no_telp = $('#uNoTelp').value.trim() || null;
  const email_google = $('#uEmailGoogle').value.trim() || null;
  if (!nama) { toast('Nama wajib diisi.', 'err'); return; }
  if (!peran) { toast('Pilih peran user.', 'err'); return; }
  try {
    if (!u) {
      const username = $('#uUser').value.trim(), pass = $('#uPass').value;
      if (!username || !pass) { toast('Username dan password awal wajib diisi.', 'err'); return; }
      if (!nip) { toast('NIP wajib diisi untuk user baru (login memakai NIP).', 'err'); return; }
      if (pass.length < 6) { toast('Password awal minimal 6 karakter.', 'err'); return; }
      await api('/api/users', { method: 'POST', body: JSON.stringify({ username, nip, nama, password: pass, peran, seksi, jabatan_fungsional: jabatan, pangkat_golongan, jabatan: jabatanTxt, bagian, no_telp, email_google }) });
      toast('User dibuat. Minta user ganti password saat login pertama.');
    } else {
      const aktif = $('#uAktif').value === '1' ? 1 : 0;
      await api('/api/users/' + id, { method: 'PUT', body: JSON.stringify({ nama, nip, peran, seksi, aktif, jabatan_fungsional: jabatan, pangkat_golongan, jabatan: jabatanTxt, bagian, no_telp, email_google }) });
      toast('User diperbarui.');
    }
    closeModal(); show('users');
  } catch (e) { toast(e.message, 'err'); }
}
async function addUser() { return simpanUserForm(null); }
async function submitEditUser(id) { return simpanUserForm(id); }
function askToggleAktif(id, keAktif, nama) {
  confirmModal(keAktif ? 'Aktifkan user?' : 'Nonaktifkan user?', (keAktif ? 'Aktifkan akun ' : 'Nonaktifkan akun ') + nama + (keAktif ? '?' : '? User nonaktif tidak bisa login sampai diaktifkan kembali.'), keAktif ? 'Aktifkan' : 'Nonaktifkan', async () => {
    try { await api('/api/users/' + id, { method: 'PUT', body: JSON.stringify({ aktif: keAktif }) }); toast(keAktif ? 'User diaktifkan.' : 'User dinonaktifkan.'); show('users'); }
    catch (e) { toast(e.message, 'err'); }
  });
}
function openResetPwModal(id, username) {
  openModal('Reset Password — @' + username,
    `<form id="resetPwForm" onsubmit="event.preventDefault(); submitResetPw(${id})">
      <label>Password baru <span class="req">*</span></label><input id="mResetPw" type="password" placeholder="Min. 6 karakter" required>
      <label>Ulangi password baru <span class="req">*</span></label><input id="mResetPw2" type="password" placeholder="Ulangi password baru" required>
      <p class="hint">User diminta ganti password saat login pertama setelah reset.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('resetPwForm').requestSubmit()">Reset Password</button>`);
}
async function submitResetPw(id) {
  const pw = $('#mResetPw').value, pw2 = $('#mResetPw2').value;
  if (pw.length < 6) { toast('Password baru minimal 6 karakter.', 'err'); return; }
  if (pw !== pw2) { toast('Password baru dan ulangannya tidak sama.', 'err'); return; }
  try { await api('/api/users/' + id + '/reset-password', { method: 'POST', body: JSON.stringify({ password: pw }) }); closeModal(); toast('Password berhasil direset.'); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- Hak Akses (v1.7 — hanya Admin TU) ---------- */
const HAK_AKSI = [['boleh_lihat', 'Lihat', 'L', 'lihat'], ['boleh_buat', 'Tambah', 'B', 'buat'], ['boleh_ubah', 'Ubah', 'U', 'ubah'], ['boleh_hapus', 'Hapus', 'H', 'hapus']];
const HAK_PERAN_SINGKAT = { KEPALA: 'Kepala', KASI: 'Kasi', KASUBSI_REGISTRASI: 'Kasubsi Reg.', KASUBSI_BIMKEMAS: 'Kasubsi Bimkemas', KASUBSI_BIMKER: 'Kasubsi Bimker', PK: 'PK', ADMIN_TU: 'Admin TU' };
let HAK_DATA = null;
let HAK_AWAL = {};
function hakLevel(f) {
  if (f.hapus) return 'Penuh';
  if (f.buat || f.ubah) return 'Kelola';
  if (f.lihat) return 'Lihat';
  return '—';
}
function hakCellFlags(modul, peran) {
  const f = { lihat: false, buat: false, ubah: false, hapus: false };
  document.querySelectorAll(`input[data-modul="${modul}"][data-peran="${peran}"]`).forEach(el => { f[el.dataset.aksi] = el.checked; });
  return f;
}
function hakCellChanged(el) {
  const lvl = document.getElementById('hakLvl-' + el.dataset.modul + '-' + el.dataset.peran);
  if (lvl) lvl.textContent = hakLevel(hakCellFlags(el.dataset.modul, el.dataset.peran));
}
async function renderHakAkses(v) {
  let d;
  try { d = await api('/api/hak-akses'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat hak akses: ${esc(e.message)}</div>`; return; }
  HAK_DATA = d;
  HAK_AWAL = {};
  (d.matriks || []).forEach(r => { HAK_AWAL[r.modul + '|' + r.peran] = { lihat: !!r.boleh_lihat, buat: !!r.boleh_buat, ubah: !!r.boleh_ubah, hapus: !!r.boleh_hapus }; });
  const peranList = d.peran || [];
  const cellHTML = (m, p) => {
    const awal = HAK_AWAL[m.kode + '|' + p.kode] || { lihat: false, buat: false, ubah: false, hapus: false };
    const terkunci = m.kode === 'hak-akses'; // baris Hak Akses terkunci untuk Admin TU
    const boxes = HAK_AKSI.map(([kol, label, huruf, aksi]) => {
      const on = awal[aksi] ? ' checked' : '';
      const dis = terkunci ? ' disabled' : '';
      return `<label class="hak-cb cb-${aksi}" title="${label}"><input type="checkbox" data-modul="${m.kode}" data-peran="${p.kode}" data-aksi="${aksi}"${on}${dis} onchange="hakCellChanged(this)">${huruf}</label>`;
    }).join('');
    return `<div class="hak-cell">${boxes}<div class="hak-level" id="hakLvl-${m.kode}-${p.kode}">${hakLevel(awal)}</div></div>`;
  };
  v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><div><h2>Hak Akses</h2>
    <p class="muted" style="margin:0">Siapa boleh membuka modul apa, dan boleh apa di dalamnya. Perubahan berlaku <b>segera</b> untuk semua user yang sedang memakai sistem.</p></div>
    <div class="btn-row"><button class="ghost" onclick="resetHakAkses()">Kembalikan ke bawaan</button><button class="primary" onclick="simpanHakAkses()">Simpan Perubahan</button></div></div>
  <p class="hint">Legenda: <b class="cb-lihat-txt">L</b> = Lihat • <b class="cb-buat-txt">B</b> = Tambah • <b class="cb-ubah-txt">U</b> = Ubah • <b class="cb-hapus-txt">H</b> = Hapus • Tingkat akses: <b>Lihat</b> &lt; <b>Kelola</b> &lt; <b>Penuh</b>. Baris <b>Hak Akses</b> terkunci — hanya Admin TU, tidak bisa diberikan ke peran lain dan tidak bisa dicabut dari Admin TU.</p>
  <div class="table-wrap"><table class="hak-table"><thead><tr><th>Modul</th>${peranList.map(p => `<th title="${esc(p.deskripsi)}">${esc(HAK_PERAN_SINGKAT[p.kode] || p.label)}<div class="th-sub">${esc(p.label)}</div></th>`).join('')}</tr></thead><tbody>
  ${d.modul.map(m => `<tr><td><b>${esc(m.label)}</b><div class="muted small">${esc(m.deskripsi)}</div>${m.kode === 'hak-akses' ? '<span class="badge gold">🔒 Terkunci</span>' : ''}</td>${peranList.map(p => `<td>${cellHTML(m, p)}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div></div>
  <div class="card anim-in-2"><h3>Yang ditegakkan matriks per modul</h3>
  <p class="muted small" style="margin-top:0">Aksi di bawah dicek dari matriks; keputusan Sidang/Anev/Izin memakai aturan khususnya.</p>
  ${d.modul.map(m => `<p class="small" style="margin:6px 0"><b>${esc(m.label)}:</b> <span class="muted">${esc(m.cakupan)}</span></p>`).join('')}</div>`;
}
function kumpulPerubahanHak() {
  const out = [];
  for (const [k, awal] of Object.entries(HAK_AWAL)) {
    const [modul, peran] = k.split('|');
    const kini = hakCellFlags(modul, peran);
    if (kini.lihat !== awal.lihat || kini.buat !== awal.buat || kini.ubah !== awal.ubah || kini.hapus !== awal.hapus)
      out.push({ modul, peran, boleh_lihat: kini.lihat ? 1 : 0, boleh_buat: kini.buat ? 1 : 0, boleh_ubah: kini.ubah ? 1 : 0, boleh_hapus: kini.hapus ? 1 : 0, _cabut: (awal.lihat && !kini.lihat) || (awal.buat && !kini.buat) || (awal.ubah && !kini.ubah) || (awal.hapus && !kini.hapus) });
  }
  return out;
}
async function simpanHakAkses() {
  const ubah = kumpulPerubahanHak();
  if (!ubah.length) { toast('Tidak ada perubahan.'); return; }
  const jalankan = async () => {
    try {
      await api('/api/hak-akses', { method: 'PUT', body: JSON.stringify({ perubahan: ubah.map(({ _cabut, ...r }) => r) }) });
      toast(`Hak akses diperbarui (${ubah.length} sel berubah) — berlaku segera.`);
      await loadHakAksesSaya(); bangunNav(); show('hak-akses');
    } catch (e) { toast(e.message, 'err'); }
  };
  const cabut = ubah.filter(u => u._cabut).length;
  if (cabut) confirmModal('Simpan perubahan hak akses?', `Ada ${cabut} sel yang aksesnya DICABUT. Peran yang kehilangan akses langsung tidak bisa membuka modul/aksi itu lagi — termasuk menu yang hilang dari layar mereka. Lanjutkan?`, 'Ya, simpan', jalankan);
  else jalankan();
}
function resetHakAkses() {
  confirmModal('Kembalikan ke bawaan?', 'Semua perubahan matriks sejak awal akan dihapus dan dikembalikan ke aturan bawaan hasil audit (sama seperti sebelum fitur ini ada). Lanjutkan?', 'Ya, kembalikan', async () => {
    try { await api('/api/hak-akses/reset', { method: 'POST' }); toast('Hak akses dikembalikan ke bawaan.'); await loadHakAksesSaya(); bangunNav(); show('hak-akses'); }
    catch (e) { toast(e.message, 'err'); }
  });
}

/* ---------- Fungsi Tugas (v1.10 — hanya Admin TU) ---------- */
// Kolom hak per fungsi: Lihat / Submit / Edit / Hapus. "Submit" =
// mengajukan/mengirim dalam alur (≈ "Buat" di matriks peran). Hapus
// TIDAK bisa diberikan lewat fungsi (hanya Kepala/Kasi/Admin TU lewat
// matriks Hak Akses) — kolomnya tampil terkunci. Modul 'users' &
// 'hak-akses' juga tidak bisa diberikan lewat fungsi.
const FUNGSI_AKSI = [['lihat', 'Lihat', 'L'], ['submit', 'Submit', 'S'], ['edit', 'Edit', 'E'], ['hapus', 'Hapus', 'H']];
const FUNGSI_MODUL_TERKUNCI = ['users', 'hak-akses'];
let FUNGSI_ALL = null, FUNGSI_PILIH = null;
async function renderFungsi(v) {
  let d;
  try { d = await api('/api/fungsi'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat fungsi tugas: ${esc(e.message)}</div>`; return; }
  FUNGSI_ALL = d;
  if (!FUNGSI_PILIH || !d.fungsi.some(f => f.kode === FUNGSI_PILIH)) FUNGSI_PILIH = d.fungsi[0] ? d.fungsi[0].kode : null;
  const pilih = d.fungsi.find(f => f.kode === FUNGSI_PILIH);
  const modulTampil = (d.modul || []).filter(m => !FUNGSI_MODUL_TERKUNCI.includes(m.kode));
  const cellHTML = (m) => {
    const awal = (pilih.hak && pilih.hak[m.kode]) || { lihat: false, submit: false, edit: false, hapus: false };
    return FUNGSI_AKSI.map(([aksi, label, huruf]) => {
      const on = awal[aksi] ? ' checked' : '';
      const dis = aksi === 'hapus' ? ' disabled' : '';
      return `<label class="hak-cb cb-${aksi === 'submit' ? 'buat' : aksi === 'edit' ? 'ubah' : aksi}" title="${label}${aksi === 'hapus' ? ' — tidak bisa lewat fungsi' : ''}"><input type="checkbox" data-modul="${m.kode}" data-aksi="${aksi}"${on}${dis}>${huruf}</label>`;
    }).join('');
  };
  v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><div><h2>Fungsi Tugas</h2>
    <p class="muted" style="margin:0">Satu pegawai boleh memegang <b>lebih dari satu fungsi</b> — haknya digabung (union) dengan hak peran. Fungsi hanya <b>menambah</b> izin, tidak pernah mencabut. Perubahan berlaku <b>segera</b>.</p></div>
    <div class="btn-row"><button class="ghost" onclick="resetFungsiHak()">Kembalikan ke bawaan</button><button class="primary" onclick="simpanFungsiHak()">Simpan Perubahan</button></div></div>
  <p class="hint">Legenda: <b class="cb-lihat-txt">L</b> = Lihat • <b class="cb-buat-txt">S</b> = Submit • <b class="cb-ubah-txt">E</b> = Edit • <b class="cb-hapus-txt">H</b> = Hapus — <b>terkunci</b>: hapus hanya Kepala/Kasi/Admin TU (atur di matriks Hak Akses). Modul Manajemen User &amp; Hak Akses tidak bisa diberikan lewat fungsi.</p>
  <div class="tabs" role="tablist">${d.fungsi.map(f => `<button type="button" role="tab" aria-selected="${f.kode === FUNGSI_PILIH}" class="${f.kode === FUNGSI_PILIH ? 'active' : ''}" onclick="pilihFungsi('${f.kode}')">${esc(f.nama)} ${f.otomatis ? '<span class="tab-count">• Otomatis</span>' : ''}</button>`).join('')}</div>
  ${pilih ? `<div class="card anim-in-2"><div class="card-head"><div><h3>${esc(pilih.nama)} ${pilih.otomatis ? '<span class="badge gold">Otomatis dari jabatan</span>' : '<span class="badge">Di-assign manual</span>'}</h3>
    <p class="muted" style="margin:0">${esc(pilih.deskripsi || '')}${pilih.otomatis ? ' — tidak bisa di-assign/cabut manual; dipegang otomatis sesuai jabatan pegawai.' : ' — di-assign ke pegawai lewat Manajemen User → Atur Fungsi.'}</p></div></div>
  <div class="table-wrap"><table class="hak-table"><thead><tr><th>Modul</th><th>Hak fungsi ini</th></tr></thead><tbody>
  ${modulTampil.map(m => `<tr><td><b>${esc(m.label)}</b><div class="muted small">${esc(m.deskripsi)}</div></td><td><div class="hak-cell">${cellHTML(m)}</div></td></tr>`).join('')}
  </tbody></table></div></div>` : '<p class="muted">Belum ada fungsi.</p>'}</div>`;
}
function pilihFungsi(kode) { FUNGSI_PILIH = kode; show('fungsi'); }
function kumpulFungsiHak() {
  const out = [];
  document.querySelectorAll('#appView input[type="checkbox"][data-modul]').forEach(el => {
    let m = out.find(x => x.modul === el.dataset.modul);
    if (!m) { m = { modul: el.dataset.modul, lihat: 0, submit: 0, edit: 0, hapus: 0 }; out.push(m); }
    m[el.dataset.aksi] = el.checked ? 1 : 0;
  });
  return out;
}
async function simpanFungsiHak() {
  const pilih = (FUNGSI_ALL && FUNGSI_ALL.fungsi || []).find(f => f.kode === FUNGSI_PILIH);
  if (!pilih) { toast('Pilih fungsi dulu.', 'err'); return; }
  const hak = kumpulFungsiHak();
  if (!hak.length) { toast('Tidak ada perubahan.', 'err'); return; }
  try {
    await api('/api/fungsi/' + pilih.id + '/hak', { method: 'PUT', body: JSON.stringify({ hak }) });
    toast('Hak fungsi ' + pilih.nama + ' diperbarui — berlaku segera.');
    await loadHakAksesSaya(); await loadFungsiSaya(); bangunNav(); show('fungsi');
  } catch (e) { toast(e.message, 'err'); }
}
function resetFungsiHak() {
  const pilih = (FUNGSI_ALL && FUNGSI_ALL.fungsi || []).find(f => f.kode === FUNGSI_PILIH);
  if (!pilih) { toast('Pilih fungsi dulu.', 'err'); return; }
  confirmModal('Kembalikan hak fungsi ke bawaan?', 'Hak fungsi ' + pilih.nama + ' dikembalikan ke aturan bawaan (§5 rancangan v1.10). Lanjutkan?', 'Ya, kembalikan', async () => {
    try { await api('/api/fungsi/' + pilih.id + '/reset', { method: 'POST' }); toast('Hak fungsi ' + pilih.nama + ' dikembalikan ke bawaan.'); await loadHakAksesSaya(); await loadFungsiSaya(); show('fungsi'); }
    catch (e) { toast(e.message, 'err'); }
  });
}
// --- Atur Fungsi di Manajemen User (Admin TU; Kepala bisa lihat) ---
async function openAturFungsiModal(userId) {
  const u = USERS_ALL.find(x => x.id === userId);
  if (!u) { toast('User tidak ditemukan.', 'err'); return; }
  let d;
  try { d = await api('/api/fungsi'); } catch (e) { toast(e.message, 'err'); return; }
  const dipegang = new Set((u.fungsi || []).filter(f => !f.otomatis).map(f => f.kode));
  const manual = d.fungsi.filter(f => !f.otomatis);
  const oto = d.fungsi.filter(f => f.otomatis);
  openModal('Atur Fungsi — ' + u.nama,
    `<p class="muted">Satu pegawai boleh memegang <b>lebih dari satu fungsi</b> — haknya digabung (union) dengan hak peran. Fungsi otomatis dari jabatan tidak bisa diubah di sini.</p>
    <div class="form-grid">${manual.map(f => `<label class="chk"><input type="checkbox" data-fungsi-kode="${f.kode}" data-fungsi-id="${f.id}" ${dipegang.has(f.kode) ? 'checked' : ''}> <span><b>${esc(f.nama)}</b><br><span class="muted small">${esc(f.deskripsi)}</span></span></label>`).join('')}</div>
    <p class="hint">Otomatis dari jabatan: ${oto.map(f => esc(f.nama) + ' — ' + ((u.fungsi || []).some(x => x.kode === f.kode) ? 'dipegang ✓' : 'tidak dipegang (' + (f.kode === 'PEJABAT' ? 'jabatan bukan Kepala/Kasi/Kasubsi' : 'jabatan bukan PK') + ')')).join(' • ')}</p>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="submitAturFungsi(${u.id})">Simpan Fungsi</button>`);
}
async function submitAturFungsi(userId) {
  const u = USERS_ALL.find(x => x.id === userId);
  const dipegang = new Set((u.fungsi || []).filter(f => !f.otomatis).map(f => f.kode));
  const rows = [...document.querySelectorAll('input[data-fungsi-kode]')];
  try {
    for (const el of rows) {
      const kode = el.dataset.fungsiKode, id = Number(el.dataset.fungsiId);
      if (el.checked && !dipegang.has(kode)) await api('/api/users/' + userId + '/fungsi', { method: 'POST', body: JSON.stringify({ fungsi_id: id }) });
      if (!el.checked && dipegang.has(kode)) await api('/api/users/' + userId + '/fungsi/' + id, { method: 'DELETE' });
    }
    closeModal(); toast('Fungsi diperbarui.'); show('users');
  } catch (e) { toast(e.message, 'err'); }
}

/* ================= MONALISA v1.2 — modul baru ================= */
/* ---------- Helper umum v1.2 ---------- */
function pagedRows(d) {
  if (Array.isArray(d)) return { rows: d, total: d.length, page: 1, limit: Math.max(d.length, 1), totalPages: 1 };
  return { rows: d.rows || [], total: d.total || 0, page: d.page || 1, limit: d.limit || 50, totalPages: d.totalPages || 1 };
}
function pagerHTML(total, page, totalPages, limit, ns) {
  const from = total ? (page - 1) * limit + 1 : 0, to = Math.min(total, page * limit);
  return `<div class="pager"><span class="muted small">Menampilkan ${from}–${to} dari ${total}</span><div class="btn-row">
    <button class="ghost sm" ${page <= 1 ? 'disabled' : ''} onclick="gotoPage('${ns}', ${page - 1})">← Sebelumnya</button>
    <span class="small">Hal ${page} / ${totalPages}</span>
    <button class="ghost sm" ${page >= totalPages ? 'disabled' : ''} onclick="gotoPage('${ns}', ${page + 1})">Berikutnya →</button></div></div>`;
}
function gotoPage(ns, p) {
  if (p < 1) return;
  if (ns === 'klien') { KLIEN_PAGE = p; loadKlien(); }
  else if (ns === 'litmas') { LITMAS.page = p; loadLitmasList(); }
  else if (ns === 'pendampingan') { PENDAMPINGAN.page = p; loadPendampinganList(); }
  else if (ns === 'sidang') { SIDANG.page = p; loadSidangList(); }
  else if (ns === 'pelanggaran') { PEL.page = p; loadPelanggaranList(); }
  else if (ns === 'buku') { BUKU.page = p; loadBukuRegister(); }
  else if (ns === 'perbaikan') { PERB.page = p; loadPerbaikanList(); }
  else if (ns === 'perbaikan-kategori') { PERB_KAT.page = p; loadPerbaikanKategoriList(); }
  else if (ns === 'mon') { MON.page = p; loadMonitoringList(); }
}
const _debTimers = {};
function debounced(key, fn, ms) { clearTimeout(_debTimers[key]); _debTimers[key] = setTimeout(fn, ms || 400); }
function todayISO(off) { const t = new Date(); t.setDate(t.getDate() + (off || 0)); return t.toISOString().slice(0, 10); }
function monthISO() { return new Date().toISOString().slice(0, 7); }
// v1.58 — picker konteks 'terdaftar_pembimbingan' (pengawasan,
// pencabutan, Bimker, izin, program pembimbingan/pengawasan):
// pencarian disaring server, hanya klien Aktif Bimbingan yang
// muncul — klien Litmas saja dan yang sudah Berakhir tidak tampil.
// Picker Litmas/Pendampingan/registrasi tanpa konteks, tidak berubah.
function klienPickerHTML(prefix, label, konteks) {
  const terdaftar = konteks === 'terdaftar_pembimbingan';
  return `<label>${label || 'Pilih klien'}</label>
  <div class="picker-wrap">
    <div class="picker"><input class="dd-kontrol" id="${prefix}Q" data-konteks="${terdaftar ? 'terdaftar_pembimbingan' : ''}" placeholder="Ketik nama / no registrasi…" autocomplete="off" oninput="klienPickerInput('${prefix}')" onkeydown="klienPickerKey(event,'${prefix}')"><button type="button" class="ghost" onclick="searchKlienPicker('${prefix}')">🔍 Cari</button></div>
    <div id="${prefix}Saran" class="klien-saran dd-list hidden" role="listbox"></div>
  </div>
  <select id="${prefix}Sel" class="picker-sel hidden" aria-hidden="true" tabindex="-1"><option value="">— Cari klien dulu, lalu pilih dari daftar —</option></select>
  <p class="hint">${terdaftar ? 'Hanya klien Aktif Bimbingan (terdaftar pembimbingan aktif) yang tampil. Klien yang baru Litmas atau sudah Berakhir harus registrasi pembimbingan dulu.' : 'Ketik nama/no registrasi, lalu klik saran.'}</p>`;
}
const PESAN_BELUM_TERDAFTAR_UI = 'Klien ini belum terdaftar layanan pembimbingan aktif — registrasi pembimbingan dulu berdasarkan SK reintegrasi/penetapan hakim.';
function klienSedangDibimbingUI(k) { return !!k && k.keaktifan === 'aktif'; }
const _pickerTimers = {};
function klienPickerInput(prefix) {
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel');
  if (sel && qEl && qEl.dataset.pilihan && qEl.value !== qEl.dataset.pilihan) { sel.value = ''; qEl.dataset.pilihan = ''; }
  clearTimeout(_pickerTimers[prefix]);
  if (!qEl || qEl.value.trim().length < 2) { const b = $('#' + prefix + 'Saran'); if (b) b.classList.add('hidden'); return; }
  _pickerTimers[prefix] = setTimeout(() => searchKlienPicker(prefix, true), 250);
}
function klienPickerKey(e, prefix) {
  const box = $('#' + prefix + 'Saran');
  const terbuka = box && !box.classList.contains('hidden');
  const items = terbuka ? [...box.querySelectorAll('.klien-saran-item')] : [];
  if (e.key === 'Enter') { e.preventDefault(); if (items.length) items[Math.max(0, items.findIndex(x => x.classList.contains('aktif')))].click(); else searchKlienPicker(prefix); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!items.length) return;
    let i = items.findIndex(x => x.classList.contains('aktif'));
    i = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    items.forEach((x, j) => x.classList.toggle('aktif', j === i));
    items[i].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Escape' && box) box.classList.add('hidden');
}
const _pickerSeq = {};
function pilihKlienSaran(prefix, id, label) {
  clearTimeout(_pickerTimers[prefix]); // batalkan pencarian tertunda
  _pickerSeq[prefix] = (_pickerSeq[prefix] || 0) + 1; // respons lama tidak menimpa pilihan
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel'), box = $('#' + prefix + 'Saran');
  if (sel) { sel.innerHTML = `<option value="${id}" selected>${esc(label)}</option>`; sel.value = String(id); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  if (qEl) { qEl.value = label; qEl.dataset.pilihan = label; }
  if (box) box.classList.add('hidden');
}
async function searchKlienPicker(prefix, diam) {
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel'), box = $('#' + prefix + 'Saran');
  const q = qEl ? qEl.value.trim() : '';
  if (!q) { if (!diam) toast('Ketik nama atau no registrasi klien dulu.', 'err'); return; }
  const seq = (_pickerSeq[prefix] = (_pickerSeq[prefix] || 0) + 1);
  const konteks = qEl && qEl.dataset ? qEl.dataset.konteks : '';
  const konteksQS = konteks ? '&konteks=' + encodeURIComponent(konteks) : '';
  try {
    const d = await api('/api/klien?q=' + encodeURIComponent(q) + '&limit=10' + konteksQS);
    if (_pickerSeq[prefix] !== seq) return; // ada pencarian/pilihan lebih baru
    let rows = pagedRows(d).rows;
    // Hasil eksak sedikit: lengkapi saran mirip. Picker form hanya
    // caseload (sama seperti /api/klien): saran berpenanda lewat_litmas
    // (klien luar caseload yang hanya ditunjuk lewat Litmas) disaring
    // untuk semua peran — Daftar Klien tetap menampilkannya berpenanda.
    if (rows.length < 3 && q.length >= 3) {
      try {
        const sd = await api('/api/klien/saran-nama?q=' + encodeURIComponent(q) + konteksQS);
        if (_pickerSeq[prefix] !== seq) return;
        for (const x of (sd.saran || [])) if (!x.lewat_litmas && !rows.some(r => String(r.id) === String(x.id))) rows.push(x);
      } catch (e) { /* saran tambahan opsional */ }
    }
    if (window.Fuse && rows.length > 1) {
      try {
        const fuse = new window.Fuse(rows, { keys: ['nama'], threshold: 0.4, ignoreLocation: true });
        const urutan = new Map(fuse.search(q).map((r, i) => [r.item.id, i]));
        rows = [...rows].sort((a, b) => (urutan.has(a.id) ? urutan.get(a.id) : 99) - (urutan.has(b.id) ? urutan.get(b.id) : 99));
      } catch (e) { /* urutan server dipakai */ }
    }
    rows = rows.slice(0, 10);
    // Belum terpilih sampai saran diklik (hindari klien pertama terkirim diam-diam).
    if (sel) sel.innerHTML = '<option value="" selected>— Klik saran untuk memilih —</option>' + rows.map(k => `<option value="${k.id}">${esc(k.nama)} — ${esc(noRegTampil(k))}</option>`).join('');
    if (box) {
      box.innerHTML = rows.length
        ? rows.map(k => { const label = k.nama + ' — ' + (noRegTampil(k) || '-'); return `<button type="button" class="klien-saran-item dd-item" role="option" onclick="pilihKlienSaran('${prefix}', ${k.id}, ${JSON.stringify(label).replace(/"/g, '&quot;')})"><b>${esc(k.nama)}</b> <span class="muted small">${esc(noRegTampil(k) || '-')}</span>${k.kategori ? ` <span class="muted small">• ${esc(k.kategori)}</span>` : ''}${klienArsipBerakhirUI(k) ? ' <span class="badge slate">Berakhir — Arsip</span>' : ''}</button>`; }).join('')
        : `<div class="ss-kosong dd-kosong">${konteks ? 'Tidak ada klien Aktif Bimbingan yang cocok. Klien yang baru Litmas atau sudah Berakhir tidak tampil di sini — registrasi pembimbingan dulu.' : 'Klien tidak ditemukan.'}</div>`;
      box.classList.remove('hidden');
    }
    if (!rows.length && !diam) toast('Klien tidak ditemukan.', 'err');
  } catch (e) { if (!diam) toast(e.message, 'err'); }
}
function pickedKlien(prefix) { const s = $('#' + prefix + 'Sel'); return s ? s.value : ''; }
function tingkatBadge(t) {
  if (!t) return '<span class="badge slate">Tingkat —</span>';
  return t === 'Berat' ? '<span class="badge danger">Berat</span>'
    : t === 'Sedang' ? '<span class="badge warn">Sedang</span>'
    : '<span class="badge">Ringan</span>';
}
function keputusanBadge(k) {
  const m = { 'Disetujui': '', 'Ditolak': 'danger', 'Ditunda': 'warn', 'Perlu Perbaikan': 'warn', 'Diajukan': 'info' };
  return `<span class="badge ${m[k] || 'slate'}">${esc(k || '-')}</span>`;
}
function usulanBadge(s) {
  return s === 'Disetujui' ? '<span class="badge">Disetujui</span>'
    : s === 'Ditolak' ? '<span class="badge danger">Ditolak</span>'
    : '<span class="badge info">Diajukan</span>';
}
function agendaUrgencyBadge(u) {
  if (u === 'Lewat') return '<span class="badge danger">Lewat</span>';
  if (u === 'Hari ini') return '<span class="badge danger">Hari ini</span>';
  if (u === 'Segera') return '<span class="badge warn">Segera</span>';
  return '<span class="badge">Normal</span>';
}
// v1.96 — stepper Litmas = pipeline Monitoring 9 tahap yang sama
// (ALUR_TAHAP_LIST/LABEL), posisi dari label progres server
// (progres_litmas_label): tidak ada lagi 6 tahap lama yang bisa
// bilang 'Laporan Selesai' sebelum laporan final Srikandi.
function litmasStep(l) {
  const label = l.progres_litmas_label || null;
  if (label) {
    const i = ALUR_TAHAP_LIST.findIndex(t => ALUR_TAHAP_LABEL_FE[t] === label);
    if (i >= 0) return i;
  }
  if (l.dianggap_selesai || l.status_tampilan === 'Selesai') return ALUR_TAHAP_LIST.length - 1;
  if (l.status === 'Selesai') return ALUR_TAHAP_LIST.indexOf('FINALISASI'); // bertugas, belum final Srikandi
  if (l.status === 'Diproses') return ALUR_TAHAP_LIST.indexOf(l.pk_id ? 'PELAKSANAAN' : 'REGISTRASI');
  return 0;
}
function litmasMiniStepper(l) {
  const cur = litmasStep(l);
  return `<div class="mini-steps">${ALUR_TAHAP_LIST.map((t, i) => { const s = ALUR_TAHAP_LABEL_FE[t]; return `<div class="mini-step ${i < cur ? 'done' : i === cur ? 'active' : ''}"><div class="mini-dot">${i < cur ? '✓' : i + 1}</div><div class="mini-label">${s}</div></div>`; }).join('')}</div>`;
}
function agendaGo(refType, refId) {
  if (!refId) return;
  if (refType === 'klien') show('profil', refId);
  else if (refType === 'sidang') show('sidang', refId);
  // v2.19 — finalisasi peserta bertugas diselesaikan PK di Tugas
  // Saya (Pengiriman Srikandi); menu Sidang TPP hanya tampil.
  else if (refType === 'finalisasi-tugas') show('tugas-saya');
  else if (refType === 'litmas') openLitmasDetail(refId);
  else if (refType === 'alur') show('alur', refId);
  else if (refType === 'jadwal') show('pembimbingan');
  // v1.3 SE 208: agenda baru 'Pengingat Pengakhiran (H-7)' & 'Batas Lapor Diri' merujuk ke klien
  else if (refType === 'pengakhiran' || refType === 'batas_lapor' || refType === 'pelimpahan') show('profil', refId);
}

/* ---------- Anev Litmas (v1.31) ---------- */
// Pemeriksa = Pembimbing Kemasyarakatan Ahli Muda/Ahli Madya saja, dipilih penulis lalu
// mengklaim/menerima; hasil mutlak pemeriksa. Pejabat hanya melihat
// progres. Episode tugas aktif semua tahun wajib anev nyata (v1.74);
// historis pasif dianggap lulus anev turunan.
function canAnev() {
  return !!(ME && ME.peran === 'PK' && ['PK_MUDA', 'PK_MADYA'].includes(ME.jabatan_fungsional));
}
function anevBadge(status, dianggapLulus) {
  if (status === 'Layak Sidang') return `<span class="badge">Layak Sidang ✓${dianggapLulus ? ' (historis)' : ''}</span>`;
  if (status === 'Perlu Perbaikan') return '<span class="badge danger">Perlu Perbaikan (Anev)</span>';
  return '<span class="badge warn">Belum Diperiksa (Anev)</span>';
}

// v1.76 — Riwayat Anev: timeline tindakan pemeriksa (terbaru dulu),
// satu sumber data server (riwayat_anev / /api/anev/riwayat).
function riwayatAnevWaktuHTML(w) {
  return w ? `${fmtTgl(w)}${String(w).length > 10 ? ' ' + esc(String(w).slice(11, 16)) : ''}` : '-';
}
function riwayatAnevBadge(e) {
  if (e.jenis === 'LAYAK_SIDANG') return '<span class="badge">Layak Sidang ✓</span>';
  if (e.jenis === 'PERLU_PERBAIKAN') return '<span class="badge danger">Perlu Perbaikan</span>';
  if (e.jenis === 'REVISI_DRAFT') return '<span class="badge info">Revisi draft</span>';
  return '<span class="badge warn">Klaim/Terima</span>';
}
function riwayatAnevTimelineHTML(rows) {
  if (!(rows || []).length) return '<p class="muted small">Belum ada riwayat anev.</p>';
  return `<ul class="timeline">${rows.map(e => `<li>${riwayatAnevBadge(e)} <b>${esc(e.label || e.jenis)}</b> — ${riwayatAnevWaktuHTML(e.waktu)}${e.pemeriksa_nama ? ' • pemeriksa ' + esc(e.pemeriksa_nama) : ''}${e.versi ? ' • draft versi ' + esc(e.versi) : ''}${e.catatan ? `<br><span class="muted small">${esc(e.catatan)}</span>` : ''}</li>`).join('')}</ul>`;
}
async function submitAnev(litmasId) {
  const hasil = $('#mAnevHasil').value;
  const catatan = $('#mAnevCatatan').value.trim();
  if (hasil === 'PERLU_PERBAIKAN' && !catatan) { toast('Catatan wajib diisi bila hasil Perlu Perbaikan Litmas — tulis apa yang harus diperbaiki PK.', 'err'); return; }
  try {
    const d = await api('/api/litmas/' + litmasId + '/anev', { method: 'POST', body: JSON.stringify({ hasil, catatan }) });
    closeModal(); toast('Anev tersimpan: ' + (d.status || hasil) + (hasil === 'PERLU_PERBAIKAN' ? ' — Litmas kembali ke PK sebagai tugas perbaikan, revisi ke pemeriksa yang sama.' : ' — Litmas masuk antrean Sidang TPP.'));
    refreshAnevBadge();
    if (CUR_VIEW === 'anev') show('anev');
    else if (CUR_VIEW === 'litmas') loadLitmasList();
    else openLitmasDetail(litmasId);
  } catch (e) { toast(e.message, 'err'); }
}
async function klaimAnev(litmasId) {
  try {
    await api('/api/litmas/' + litmasId + '/anev/klaim', { method: 'POST', body: JSON.stringify({}) });
    toast('Tugas anev diterima — silakan periksa dan putuskan.');
    refreshAnevBadge();
    if (CUR_VIEW === 'anev') show('anev');
    else openLitmasDetail(litmasId);
  } catch (e) { toast(e.message, 'err'); }
}
// v1.72 — dropdown calon kosong tidak lagi bisu: jelaskan sebabnya
// (pool Ahli Muda/Madya setingkat/di atas penulis, selain penulis
// sendiri, memang belum ada) + jalan keluarnya.
function pesanCalonAnevKosong(d) {
  const penulis = d && d.penulis_jabatan_label ? ` Penulis Litmas ini ${esc(d.penulis_jabatan_label)}.` : '';
  return `Belum ada pemeriksa yang bisa dipilih: tidak ada Pembimbing Kemasyarakatan Ahli Muda/Ahli Madya aktif setingkat atau di atas penulis selain penulis sendiri.${penulis} `
    + (modeSimulasi()
      ? 'Di Mode Simulasi tersedia akun pemeriksa contoh Ahli Muda/Ahli Madya — muat ulang halaman bila belum tampil.'
      : 'Admin TU perlu memeriksa Jenjang PK di Manajemen User (Ahli Muda/Ahli Madya), atau jalankan Mode Simulasi untuk memakai akun pemeriksa contoh.');
}
// Penulis memilih pemeriksa dari daftar calon pool (jenjang dicek server).
async function loadAnevAssignBox(litmasId) {
  const el = document.getElementById('anevAssignBox');
  if (!el) return;
  try {
    const d = await api('/api/litmas/' + litmasId + '/anev/calon');
    const pen = d.penugasan;
    if (d.dianggap_lulus) { el.innerHTML = '<p class="muted small">Litmas historis pasif dianggap sudah lulus anev.</p>'; return; }
    el.innerHTML = `<div class="form" style="margin-top:10px">
      <div class="row"><label>Pilih pemeriksa Anev (Pembimbing Kemasyarakatan Ahli Muda/Ahli Madya)<select id="mAnevCalon">
        <option value="">— Pilih pemeriksa —</option>
        ${(d.calon || []).map(c => `<option value="${c.id}" ${pen && Number(pen.pemeriksa_id) === Number(c.id) ? 'selected' : ''}>${esc(c.nama)} — ${esc(c.jabatan_label || '')} • Seksi ${esc(c.seksi)}</option>`).join('')}
      </select></label></div>
      ${(d.calon || []).length ? '' : `<p class="muted small">${pesanCalonAnevKosong(d)}</p>`}
      ${pen ? `<p class="muted small">Ditugaskan ke <b>${esc(pen.pemeriksa_nama || '—')}</b> (${fmtTgl(pen.tgl_ditugaskan)})${pen.diterima_pada ? ' — sudah diklaim/diterima, hanya pemeriksa itu yang boleh memutuskan (hasil mutlak).' : ' — menunggu pemeriksa mengklaim/menerima.'}</p>` : '<p class="muted small">Belum ada pemeriksa — pilih di sini, atau pemeriksa mengambil dari antrean Menunggu pemeriksa.</p>'}
      <div class="modal-actions"><button class="primary" onclick="submitAnevAssign(${litmasId})">Tugaskan Pemeriksa</button></div></div>`;
  } catch (e) { el.innerHTML = `<p class="muted small">Calon pemeriksa tidak bisa dimuat: ${esc(e.message)}</p>`; }
}
async function submitAnevAssign(litmasId) {
  const sel = $('#mAnevCalon');
  if (!sel || !sel.value) { toast('Pilih pemeriksa dulu.', 'err'); return; }
  try {
    await api('/api/litmas/' + litmasId + '/anev/assign', { method: 'POST', body: JSON.stringify({ pemeriksa_id: Number(sel.value) }) });
    toast('Pemeriksa anev ditugaskan — menunggu diklaim/diterima.');
    refreshAnevBadge();
    openLitmasDetail(litmasId);
  } catch (e) { toast(e.message, 'err'); }
}
// Chat diskusi anev v1.12: penulis + pemeriksa menulis, pejabat/
// Admin TU membaca saja (ditegakkan server).
async function loadDiskusiAnev(litmasId) {
  const el = document.getElementById('diskusiAnevBox');
  if (!el) return;
  try {
    const d = await api('/api/litmas/' + litmasId + '/diskusi');
    const rows = d.pesan || [];
    el.innerHTML = `<div class="chat-wrap">${rows.length ? rows.map(m => m.sistem
      ? `<div class="chat-sistem">${esc(String(m.pesan || '').replace(/\s*\([^)]*\.(?:pdf|docx?|jpe?g|png)\)/gi, ''))}<br><span class="muted small">${fmtTgl(m.created_at)} • ${String(m.created_at || '').slice(11, 16)}</span></div>`
      : `<div class="chat-bubble ${Number(m.pengirim_id) === Number(ME.id) ? 'chat-me' : 'chat-other'}"><div class="chat-meta"><b>${esc(m.pengirim_nama || '—')}</b> • ${fmtTgl(m.created_at)} ${String(m.created_at || '').slice(11, 16)}</div>${esc(m.pesan)}</div>`).join('')
      : '<p class="muted small">Belum ada pesan — mulai diskusi dengan pemeriksa di sini.</p>'}</div>
      ${d.boleh_tulis ? `<div class="chat-input-row"><input id="mDiskusiPesan" maxlength="2000" placeholder="Tulis pesan untuk pemeriksa / PK…" onkeydown="if(event.key==='Enter') submitDiskusiAnev(${litmasId})"><button class="primary" onclick="submitDiskusiAnev(${litmasId})">Kirim</button></div>` : '<p class="muted small">Riwayat diskusi tersimpan permanen — Anda hanya bisa membaca riwayat ini.</p>'}`;
  } catch (e) { el.innerHTML = `<p class="muted small">Diskusi tidak bisa dimuat: ${esc(e.message)}</p>`; }
}
async function submitDiskusiAnev(litmasId) {
  const inp = document.getElementById('mDiskusiPesan');
  if (!inp || !inp.value.trim()) { toast('Tulis pesan dulu.', 'err'); return; }
  try {
    await api('/api/litmas/' + litmasId + '/diskusi', { method: 'POST', body: JSON.stringify({ pesan: inp.value.trim() }) });
    loadDiskusiAnev(litmasId);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- 1. Litmas ---------- */
// v1.20.5 tambahan — filter tahun tampilan: default 2027 (tahun berjalan
// per framing 2027; Litmas 2026 dipisah — data TIDAK diubah). Tahun = tahun
// tahun noreg Litmas (v1.44; fallback tgl_diterima/tgl_permintaan).
// 'semua' = semua tahun; 'tanpa' = tahun tidak terbaca.
const LITMAS = { page: 1, limit: 20, q: '', status: '', pk_id: '', pk_kosong: '', berjalan: '', terdaftar: '', tahun: '2027', kategori: '', kecamatan: '', jenis_litmas: '' };
let LITMAS_ROWS = []; let LITMAS_PERKAT = null;
async function renderLitmas(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Litmas</h2><p class="muted" style="margin:0">${modeSimulasi() ? 'Mode Simulasi: alur penuh semua tahun; filter tahun tampilan tetap bisa diganti.' : 'Filter awal <b>tahun 2027</b>; episode tugas aktif semua tahun tetap berjalan — ganti filter untuk melihatnya.'} Klik nomor untuk detail.</p></div>
    <div class="btn-row"><button class="ghost" onclick="cetakDariElemen('litmasPrint', 'Laporan Litmas')">🖨 Cetak</button></div></div>
    <div class="toolbar">
      <div class="search"><input id="litQ" placeholder="Cari nama klien / no registrasi / no permintaan…" value="${esc(LITMAS.q)}" oninput="LITMAS.q=this.value; debounced('litmas', ()=>{LITMAS.page=1; loadLitmasList();})"></div>
      <select id="litTahun" title="Filter awal 2027 — Litmas tahun lain tetap ada; ganti filter untuk melihatnya." onchange="LITMAS.tahun=this.value; LITMAS.page=1; loadLitmasList()"><option value="2027" ${LITMAS.tahun === '2027' ? 'selected' : ''}>Tahun 2027</option><option value="semua" ${LITMAS.tahun === 'semua' ? 'selected' : ''}>Semua tahun</option><option value="tanpa" ${LITMAS.tahun === 'tanpa' ? 'selected' : ''}>Tanpa tahun permintaan</option></select>
      <select onchange="LITMAS.status=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua status</option>${['Masuk', 'Diproses', 'Selesai'].map(s => `<option value="${s}" ${LITMAS.status === s ? 'selected' : ''}>${s === 'Selesai' ? 'Litmas Selesai' : s}</option>`).join('')}</select>
      <select onchange="LITMAS.kategori=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Dewasa &amp; Anak</option><option ${LITMAS.kategori === 'Dewasa' ? 'selected' : ''}>Dewasa</option><option ${LITMAS.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select>
      <select onchange="LITMAS.kecamatan=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua kecamatan</option>${(REFS.kecamatan || []).map(x => `<option value="${x.id}" ${String(LITMAS.kecamatan) === String(x.id) ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select>
      <select onchange="LITMAS.jenis_litmas=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua jenis Litmas</option>${JENIS_LITMAS.map(j => `<option value="${esc(j.kode)}" ${LITMAS.jenis_litmas === j.kode ? 'selected' : ''}>${esc(j.nama)}</option>`).join('')}</select>
      <select onchange="LITMAS.pk_id=this.value; LITMAS.page=1; loadLitmasList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(LITMAS.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
      ${bisaLihatPkKosong() ? `<label class="chk" title="Hanya Litmas yang PK-nya masih kosong"><input type="checkbox" ${LITMAS.pk_kosong ? 'checked' : ''} onchange="LITMAS.pk_kosong=this.checked?'1':''; LITMAS.page=1; loadLitmasList()"> PK kosong</label>` : ''}
      <label class="chk" title="Hanya Litmas yang masih berjalan"><input type="checkbox" ${LITMAS.berjalan ? 'checked' : ''} onchange="LITMAS.berjalan=this.checked?'1':''; LITMAS.page=1; loadLitmasList()"> Hanya yang berjalan</label>
      <select onchange="LITMAS.terdaftar=this.value; LITMAS.page=1; loadLitmasList()" title="Klien Litmas ini terdaftar pembimbingan atau hanya Litmas"><option value="">Terdaftar &amp; Litmas-only</option><option value="1" ${LITMAS.terdaftar === '1' ? 'selected' : ''}>Klien terdaftar pembimbingan</option><option value="0" ${LITMAS.terdaftar === '0' ? 'selected' : ''}>Litmas-only</option></select>
    </div>
    <div id="litmasList">${skeletonSection('tabel')}</div>
  </div>
  <div class="print-only" id="litmasPrint"></div>`;
  isiOpsiTahunLitmas();
  loadLitmasList();
}
// Isi pilihan tahun dari server (tahun yang ada di data + jumlahnya), tanpa
// mengubah pilihan aktif. Gagal dimuat = tetap opsi dasar (2027/semua/tanpa).
async function isiOpsiTahunLitmas() {
  const sel = document.getElementById('litTahun'); if (!sel) return;
  try {
    const t = await api('/api/litmas/tahun');
    const tahun = (t.tahun || []).map(r => String(r.tahun));
    if (!tahun.includes('2027')) tahun.unshift('2027');
    const cur = LITMAS.tahun;
    sel.innerHTML = tahun.map(y => `<option value="${esc(y)}" ${cur === y ? 'selected' : ''}>Tahun ${esc(y)}</option>`).join('')
      + `<option value="semua" ${cur === 'semua' ? 'selected' : ''}>Semua tahun</option>`
      + `<option value="tanpa" ${cur === 'tanpa' ? 'selected' : ''}>Tanpa tahun permintaan (${t.tanpaTahun || 0})</option>`;
  } catch (e) { /* opsi dasar tetap dipakai */ }
}
async function loadLitmasList() {
  const el = $('#litmasList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(LITMAS.page), limit: String(LITMAS.limit) });
  if (LITMAS.q) qs.set('q', LITMAS.q);
  if (LITMAS.status) qs.set('status', LITMAS.status);
  if (LITMAS.pk_id) qs.set('pk_id', LITMAS.pk_id);
  if (LITMAS.pk_kosong) qs.set('pk_kosong', '1');
  if (LITMAS.berjalan) qs.set('berjalan', '1');
  if (LITMAS.terdaftar) qs.set('terdaftar', LITMAS.terdaftar);
  if (LITMAS.kategori) qs.set('kategori', LITMAS.kategori);
  if (LITMAS.kecamatan) qs.set('kecamatan', LITMAS.kecamatan);
  if (LITMAS.jenis_litmas) qs.set('jenis_litmas', LITMAS.jenis_litmas);
  if (LITMAS.tahun && LITMAS.tahun !== 'semua') qs.set('tahun', LITMAS.tahun);
  try {
    const d = await api('/api/litmas?' + qs.toString());
    const pg = pagedRows(d);
    LITMAS_ROWS = pg.rows; LITMAS.page = pg.page; LITMAS_PERKAT = d.perKategori || null;
    if (!pg.rows.length) { el.innerHTML = emptyState('📄', 'Tidak ada Litmas yang cocok', 'Coba ubah tahun Litmas (saat ini: ' + (LITMAS.tahun === 'semua' ? 'semua tahun' : LITMAS.tahun === 'tanpa' ? 'tanpa tahun permintaan' : 'tahun ' + LITMAS.tahun) + ') atau hapus filter status / PK.'); return; }
    el.innerHTML = `${LITMAS_PERKAT ? `<p class="hint" style="margin:0 0 8px"><span class="badge info">Dewasa ${LITMAS_PERKAT.Dewasa || 0}</span> <span class="badge violet">Anak ${LITMAS_PERKAT.Anak || 0}</span> <span class="muted">dari ${pg.total} Litmas hasil filter saat ini</span></p>` : ''}<div class="table-wrap"><table><thead><tr><th>No Permintaan</th><th>Klien</th><th>Kategori</th><th>Jenis Litmas</th><th>Pemohon</th><th>Tenggat</th><th>Kelengkapan</th><th>PK</th><th>Progres</th><th>Anev</th><th>Rekomendasi</th><th></th></tr></thead><tbody>
    ${pg.rows.map(l => { const jl = jenisLitmasByKode(l.jenis_litmas); return `<tr>
      <td><button class="linklike" onclick="openLitmasDetail(${l.id})">${esc(l.no_permintaan || '-')}</button>${l.no_registrasi_litmas ? `<br><span class="muted small">No. Reg Litmas: ${esc(l.no_registrasi_litmas)}</span>` : ''}</td>
      <td><button class="linklike" onclick="show('profil',${l.klien_id})">${esc(l.klien_nama || '-')}</button><br><span class="muted small">${esc(noRegTampil(l))}</span></td>
      <td>${kategoriBadge(l.klien_kategori)}</td>
      <td>${l.jenis_litmas ? esc(jl ? jl.nama : l.jenis_litmas) + (jl ? `<br><span class="muted small">${jl.hari_kerja} hari kerja • ${esc(jl.kategori || '')}</span>` : '') : '-'}</td>
      <td>${esc(l.pemohon || '-')}</td>
      <td>${fmtTgl(l.deadline)}${l.progres_litmas_label === 'Alur Selesai' || l.dianggap_selesai ? '' : '<br>' + (l.sisa_hari_kerja !== undefined && l.sisa_hari_kerja !== null ? sisaHariKerjaBadge(l.sisa_hari_kerja) : urgencyBadge(l.deadline))}</td>
      <td>${l.kelengkapan ? `<span class="badge ${l.kelengkapan === 'Lengkap' ? '' : 'danger'}">${esc(l.kelengkapan)}</span>` : '-'}</td>
      <td>${esc(l.pk_nama || '-')}</td>
      <td>${l.progres_litmas_label ? `<span class="badge ${l.progres_litmas_label === 'Alur Selesai' ? '' : 'info'}">${esc(l.progres_litmas_label)}</span>` : litmasStatusBadge(l.status_tampilan || l.status)}${l.dianggap_selesai ? `<br><span class="badge slate">Litmas historis</span>` : ''}</td>
      <td>${anevBadge(l.anev_status || 'Belum Diperiksa', l.anev_dianggap_lulus)}</td>
      <td class="small">${esc(l.rekomendasi || '—')}</td>
      <td>${bisaBagianRegistrasi() ? ` <button class="ghost sm" onclick="openLitmasRevisiModal(${l.id})">Ubah Data Litmas</button>` : ''}</td></tr>`; }).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'litmas')}`;
    const pr = $('#litmasPrint');
    if (pr) pr.innerHTML = `<h2>Laporan Litmas — ${esc(INST.nama)}</h2><p class="muted">Dicetak ${new Date().toLocaleDateString('id-ID')} • Tahun ${LITMAS.tahun === 'semua' ? 'semua' : LITMAS.tahun === 'tanpa' ? 'tanpa tahun permintaan' : LITMAS.tahun} • Halaman ${pg.page} dari ${pg.totalPages} • Total ${pg.total} Litmas</p>
    <table class="print-table"><thead><tr><th>No Permintaan</th><th>Klien</th><th>Pemohon</th><th>Tenggat</th><th>Rekomendasi</th></tr></thead><tbody>
    ${pg.rows.map(l => `<tr><td>${esc(l.no_permintaan || '-')}${l.no_registrasi_litmas ? `<br>No. Reg Litmas: ${esc(l.no_registrasi_litmas)}` : ''}</td><td>${esc(l.klien_nama || '-')}</td><td>${esc(l.pemohon || '-')}</td><td>${fmtTgl(l.deadline)}</td><td>${esc(l.rekomendasi || '—')}</td></tr>`).join('')}
    </tbody></table>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat Litmas: ${esc(e.message)}</div>`; }
}
async function openLitmasDetail(id) {
  try {
    const l = await api('/api/litmas/' + id);
    const jl = jenisLitmasByKode(l.jenis_litmas);
    // v1.31 — penulis memilih pemeriksa Ahli Muda/Ahli Madya; pemeriksa
    // mengklaim/menerima lalu memutuskan (mutlak). Pejabat baca saja.
    const isPenulis = l.pk_id && Number(l.pk_id) === Number(ME.id);
    const isPemeriksa = l.penugasan && Number(l.penugasan.pemeriksa_id) === Number(ME.id);
    const anevLolos = l.anev_status === 'Layak Sidang';
    const anevPerlu = l.anev_status === 'Perlu Perbaikan';
    openModal('Litmas ' + (l.no_permintaan || '#' + l.id),
      `<div class="modal-tabs-wrap">
      ${modalTabsHTML([['tabLitRingkas', 'Ringkasan'], ['tabLitAnev', 'Anev & Diskusi'], ['tabLitRiwayat', 'Penggalian & Riwayat']], 'tabLitRingkas')}
      <div class="modal-tab-panel" id="tabLitRingkas">
      <div class="section-label" style="margin-top:0">Alur Litmas</div>${litmasMiniStepper(l)}
      <dl class="kv" style="margin-top:14px">
        <dt>Klien</dt><dd><b>${esc(l.klien_nama)}</b> (${esc(noRegTampil(l) || '-')})</dd>
        ${l.jenis_litmas ? `<dt>Jenis Litmas</dt><dd>${esc(jl ? jl.nama : l.jenis_litmas)}${jl ? ` • ${jl.hari_kerja} hari kerja` : ''}</dd>` : ''}
        ${l.pemohon ? `<dt>Pemohon</dt><dd>${esc(l.pemohon)}</dd>` : ''}
        ${l.tgl_permintaan ? `<dt>Tanggal permintaan</dt><dd>${fmtTgl(l.tgl_permintaan)}</dd>` : ''}
        ${l.tgl_diterima ? `<dt>Tanggal diterima</dt><dd>${fmtTgl(l.tgl_diterima)}</dd>` : ''}
        <dt>Tenggat</dt><dd>${fmtTgl(l.deadline)} ${l.sisa_hari_kerja !== undefined && l.sisa_hari_kerja !== null ? sisaHariKerjaBadge(l.sisa_hari_kerja) : urgencyBadge(l.deadline)}${l.alasan_deadline_manual ? `<br><span class="muted small">Tenggat manual: ${esc(l.alasan_deadline_manual)}</span>` : ''}</dd>
        ${l.jenis_litmas === 'ANTAR_BAPAS' ? `<dt>Tenggat pemenuhan data</dt><dd>${fmtTgl(l.deadline_pemenuhan_data)} <span class="muted small">(2 hari anak / 3 hari dewasa, SE 208)</span></dd>` : ''}
        ${l.kelengkapan ? `<dt>Kelengkapan</dt><dd>${esc(l.kelengkapan)}${l.alasan_penolakan ? `<br><span class="muted small">Alasan: ${esc(l.alasan_penolakan)}</span>` : ''}</dd>` : ''}
        ${l.penilaian_mutu ? `<dt>Penilaian mutu</dt><dd>${esc(l.penilaian_mutu)}</dd>` : ''}
        <dt>Penjamin</dt><dd>${esc((l.penjamin_tertaut && l.penjamin_tertaut.nama) || l.penjamin_nama || '-')} ${((l.penjamin_tertaut && l.penjamin_tertaut.hubungan) || l.penjamin_hubungan) ? '(' + esc((l.penjamin_tertaut && l.penjamin_tertaut.hubungan) || l.penjamin_hubungan) + ')' : ''} ${((l.penjamin_tertaut && l.penjamin_tertaut.no_telp) || l.penjamin_telp) ? '• Telp ' + esc((l.penjamin_tertaut && l.penjamin_tertaut.no_telp) || l.penjamin_telp) : ''} ${(l.penjamin_tertaut ? l.penjamin_tertaut.surat_pernyataan_kesanggupan : l.penjamin_pernyataan) ? '• pernyataan penjamin diterima' : ''}</dd>
        ${l.jenis_litmas === 'ANTAR_BAPAS' ? `<dt>Bapas asal → tujuan</dt><dd>${esc(l.bapas_asal || '-')} → ${esc(l.bapas_tujuan || '-')}</dd>` : ''}
        ${l.pk_nama ? `<dt>PK</dt><dd>${esc(l.pk_nama)}</dd>` : ''}
        ${l.jalur_kuhap ? `<dt>Jalur KUHAP</dt><dd>${esc(l.jalur_kuhap)}</dd>` : ''}
        ${l.pasal54 ? `<dt>Pasal 54</dt><dd>${esc(l.pasal54)}</dd>` : ''}
        <dt>Progres</dt><dd>${esc(l.progres_litmas_label || l.status_tampilan || l.status)}${l.dianggap_selesai ? ' <span class="badge slate">Litmas historis</span>' : ''}</dd>
        ${l.rekomendasi ? `<dt>Rekomendasi</dt><dd>${esc(l.rekomendasi)}</dd>` : ''}
        <dt>Sprint (Surat Perintah)</dt><dd>${l.sprint ? esc(l.sprint.nomor) + ' — ' + (l.sprint.status === 'TERBIT' ? 'Terbit' : 'Draf') : 'Belum dibuat'} ${sprintButtonsHTML(l.id, l.sprint)}</dd>
        ${l.no_registrasi_litmas ? `<dt>No. Reg Litmas</dt><dd>${esc(l.no_registrasi_litmas)}</dd>` : ''}
        ${l.pengingat_terakhir ? `<dt>Pengingat WhatsApp</dt><dd>${pengingatBadge(l.pengingat_terakhir)} ${fonnteNonaktifBadge(l.fonnte_aktif)}</dd>` : ''}</dl>
      </div>
      <div class="modal-tab-panel hidden" id="tabLitAnev">
      <h3 style="margin-top:0">Anev — gerbang Sidang TPP</h3>
      <p>${anevBadge(l.anev_status || 'Belum Diperiksa', l.anev_dianggap_lulus)} <span class="muted small">${l.anev_dianggap_lulus ? 'Litmas historis pasif dianggap lulus anev.' : 'Pemeriksa Ahli Muda/Madya, hasil mutlak pemeriksa.'}</span></p>
      <div class="section-label">Riwayat Anev</div>
      ${(l.riwayat_anev || []).length ? riwayatAnevTimelineHTML(l.riwayat_anev) : (l.anev_dianggap_lulus ? '<p class="muted small">Historis pasif — tidak ada riwayat pemeriksaan anev.</p>' : '<p class="muted small">Belum ada riwayat anev.</p>')}
      ${(!l.anev_dianggap_lulus && isPemeriksa && !l.penugasan.diterima_pada) ? `<div class="notice" style="margin-top:10px">Anda dipilih sebagai pemeriksa anev Litmas ini. <button class="primary sm" onclick="klaimAnev(${l.id})">Klaim / Terima Tugas</button></div>` : ''}
      ${(!l.anev_dianggap_lulus && canAnev() && !isPenulis && !l.penugasan && l.status === 'Selesai' && !anevLolos) ? `<div class="notice" style="margin-top:10px">Litmas ini belum ada pemeriksa. <button class="primary sm" onclick="klaimAnev(${l.id})">Ambil Pemeriksaan Litmas</button></div>` : ''}
      ${(!l.anev_dianggap_lulus && isPemeriksa && l.penugasan.diterima_pada && !anevLolos) ? `<div class="form" style="margin-top:10px">
        <div class="row"><label>Hasil pemeriksaan Anev<select id="mAnevHasil"><option value="LAYAK_SIDANG">Layak Sidang — layak dibawa ke Sidang TPP</option><option value="PERLU_PERBAIKAN">Perlu Perbaikan Litmas — kembalikan ke PK</option></select></label></div>
        <div class="row"><label>Catatan (wajib bila Perlu Perbaikan Litmas)<textarea id="mAnevCatatan" rows="2" placeholder="Tulis apa yang harus diperbaiki PK…"></textarea></label></div>
        <div class="modal-actions"><button class="primary" onclick="submitAnev(${l.id})">Simpan Hasil Anev</button></div>
      </div>` : (isPenulis && !l.anev_dianggap_lulus ? `<p class="muted small">Anda penulisnya — pilih pemeriksa Ahli Muda/Madya di bawah.${anevPerlu ? ' Revisi ke pemeriksa yang sama.' : ''}</p>` : '')}
      ${(!l.anev_dianggap_lulus && isPenulis && !anevLolos && !anevPerlu && !(l.penugasan && l.penugasan.diterima_pada)) ? `<div id="anevAssignBox" style="margin-top:10px">${skeletonSection('panel')}</div>` : (l.penugasan && !l.anev_dianggap_lulus ? `<p class="muted small">Pemeriksa: <b>${esc(l.penugasan.pemeriksa_nama || '—')}</b>${l.penugasan.diterima_pada ? ' — sudah diklaim/diterima.' : ' — menunggu diklaim/diterima.'}</p>` : '')}
      <div class="divider"></div>
      <h3>Diskusi Anev</h3>
      <p class="muted small">Penulis + pemeriksa saja.</p>
      ${l.pelaksanaan && l.pelaksanaan.laporan_draft ? `<p class="muted small">Laporan Litmas draft: <b>versi ${esc(l.pelaksanaan.versi_draft || 1)}</b> ${tombolPreviewHTML(l.pelaksanaan.laporan_draft.download_url, '⬇ Unduh laporan', 'Laporan Litmas Draft', 'linklike')}</p>` : ''}
      <div id="diskusiAnevBox" style="margin-top:10px">${skeletonSection('daftar')}</div>
      </div>
      <div class="modal-tab-panel hidden" id="tabLitRiwayat">
      <h3 style="margin-top:0">Hasil Penggalian Data</h3>
      ${(l.penggalian_penjamin || l.penggalian_masyarakat || l.penggalian_pemerintah || l.penggalian_lain) ? `<dl class="kv">
        ${l.penggalian_penjamin ? `<dt>Wawancara penjamin</dt><dd>${esc(l.penggalian_penjamin)}</dd>` : ''}
        ${l.penggalian_masyarakat ? `<dt>Wawancara masyarakat</dt><dd>${esc(l.penggalian_masyarakat)}</dd>` : ''}
        ${l.penggalian_pemerintah ? `<dt>Wawancara pemerintah setempat</dt><dd>${esc(l.penggalian_pemerintah)}</dd>` : ''}
        ${l.penggalian_lain ? `<dt>Lain-lain</dt><dd>${esc(l.penggalian_lain)}</dd>` : ''}</dl>` : '<p class="muted small">Belum ada hasil penggalian data.</p>'}
      </div>
      </div>`,
      `<button class="ghost" onclick="closeModal()">Tutup</button><button class="ghost" onclick="closeModal(); show('profil',${l.klien_id})">Profil Klien 360 →</button>${bisaBagianRegistrasi() ? `<button class="ghost" onclick="closeModal(); openLitmasRevisiModal(${l.id})">Ubah Data Litmas</button>` : ''}`);
    if (!l.anev_dianggap_lulus && isPenulis && !anevLolos && !anevPerlu && !(l.penugasan && l.penugasan.diterima_pada)) loadAnevAssignBox(l.id);
    loadDiskusiAnev(l.id);
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- Pendampingan v1.29 ---------- */
// Layanan tersendiri pendampingan anak (Kepolisian/Kejaksaan/
// Pengadilan + Diversi). Daftar disaring server per peran (PK:
// caseload-nya); tambah manual hanya Registrasi.
const JENIS_PENDAMPINGAN_LABEL = {
  'Pendampingan.Pol': 'Pendampingan di Kepolisian',
  'Pendampingan.Kjk': 'Pendampingan di Kejaksaan',
  'Pendampingan.PN': 'Pendampingan di Pengadilan',
  'Div.Pol': 'Pendampingan Diversi di Kepolisian',
  'Div.Kjk': 'Pendampingan Diversi di Kejaksaan',
  'Div.PN': 'Pendampingan Diversi di Pengadilan',
};
const PENDAMPINGAN = { page: 1, limit: 20, q: '', jenis: '', tahun: 'semua', status: '' };
async function renderPendampingan(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pendampingan Anak</h2><p class="muted" style="margin:0">Kepolisian, Kejaksaan, Pengadilan, dan Diversi. Klik nomor registrasi untuk detail.</p></div>
    <div class="btn-row">${bisaBagianRegistrasi() ? '<button class="gold" onclick="show(\'registrasi-wizard\', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button>' : ''}</div></div>
    <p class="muted small">Pendampingan lahir dari Assign Layanan wizard Registrasi. Menu ini untuk melihat, memantau, dan mencatat hasil pelaksanaan.</p>
    <div class="toolbar">
      <div class="search"><input id="pendQ" placeholder="Cari nama anak / no register…" value="${esc(PENDAMPINGAN.q)}" oninput="PENDAMPINGAN.q=this.value; debounced('pendampingan', ()=>{PENDAMPINGAN.page=1; loadPendampinganList();})"></div>
      <select onchange="PENDAMPINGAN.jenis=this.value; PENDAMPINGAN.page=1; loadPendampinganList()"><option value="">Semua jenis</option>${Object.entries(JENIS_PENDAMPINGAN_LABEL).map(([kode, label]) => `<option value="${esc(kode)}" ${PENDAMPINGAN.jenis === kode ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>
      <select id="pendTahun" onchange="PENDAMPINGAN.tahun=this.value; PENDAMPINGAN.page=1; loadPendampinganList()"><option value="semua" ${PENDAMPINGAN.tahun === 'semua' ? 'selected' : ''}>Semua tahun</option></select>
      <select onchange="PENDAMPINGAN.status=this.value; PENDAMPINGAN.page=1; loadPendampinganList()"><option value="">Semua status</option>${['Berjalan', 'Selesai'].map(st => `<option ${PENDAMPINGAN.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
    </div>
    <div id="pendampinganList">${skeletonSection('tabel')}</div>
  </div>`;
  isiOpsiTahunPendampingan();
  loadPendampinganList();
}
async function isiOpsiTahunPendampingan() {
  const sel = document.getElementById('pendTahun'); if (!sel) return;
  try {
    const t = await api('/api/pendampingan/tahun');
    const cur = PENDAMPINGAN.tahun;
    sel.innerHTML = `<option value="semua" ${cur === 'semua' ? 'selected' : ''}>Semua tahun</option>`
      + (t.tahun || []).filter(r => r.tahun).map(r => `<option value="${esc(r.tahun)}" ${cur === String(r.tahun) ? 'selected' : ''}>Tahun ${esc(r.tahun)} (${r.jumlah})</option>`).join('');
  } catch (e) { /* opsi dasar tetap dipakai */ }
}
async function loadPendampinganList() {
  const el = $('#pendampinganList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(PENDAMPINGAN.page), limit: String(PENDAMPINGAN.limit) });
  if (PENDAMPINGAN.q) qs.set('q', PENDAMPINGAN.q);
  if (PENDAMPINGAN.jenis) qs.set('jenis', PENDAMPINGAN.jenis);
  if (PENDAMPINGAN.status) qs.set('status', PENDAMPINGAN.status);
  if (PENDAMPINGAN.tahun && PENDAMPINGAN.tahun !== 'semua') qs.set('tahun', PENDAMPINGAN.tahun);
  try {
    const d = await api('/api/pendampingan?' + qs.toString());
    const pg = pagedRows(d);
    PENDAMPINGAN.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('🤝', 'Tidak ada pendampingan yang cocok', 'Coba ubah filter jenis, tahun, atau status.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No Register</th><th>Nama Anak</th><th>Jenis</th><th>Tgl Pendampingan</th><th>PK</th><th>Status</th></tr></thead><tbody>
    ${pg.rows.map(r => `<tr>
      <td><button class="linklike" onclick="openPendampinganDetail(${r.id})">${esc(r.no_register || '-')}</button></td>
      <td><button class="linklike" onclick="show('profil',${r.klien_id})">${esc(r.klien_nama || '-')}</button><br><span class="muted small">${esc(noRegTampil(r))}</span></td>
      <td>${esc(r.jenis_label || JENIS_PENDAMPINGAN_LABEL[r.jenis] || r.jenis)}</td>
      <td>${fmtTgl(r.tgl_pendampingan || r.tgl_registrasi)}</td>
      <td>${esc(r.pk_nama || 'PK belum tertaut')}</td>
      <td><span class="badge ${r.status === 'Selesai' ? '' : 'warn'}">${esc(r.status)}</span></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'pendampingan')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat pendampingan: ${esc(e.message)}</div>`; }
}
async function openPendampinganDetail(id) {
  try {
    const r = await api('/api/pendampingan/' + id);
    const baris = (label, nilai) => `<dt>${label}</dt><dd>${esc(nilai || '-')}</dd>`;
    openModal('Pendampingan ' + (r.no_register || '#' + r.id),
      `<dl class="kv" style="margin-top:0">
        <dt>Anak</dt><dd><b>${esc(r.klien_nama || '-')}</b> (${esc(noRegTampil(r) || '-')})</dd>
        ${baris('Jenis pendampingan', r.jenis_label || JENIS_PENDAMPINGAN_LABEL[r.jenis] || r.jenis)}
        ${baris('Status', r.status)}
        ${baris('No surat masuk', r.no_surat_masuk)}
        <dt>Tanggal surat masuk</dt><dd>${fmtTgl(r.tgl_surat_masuk)}</dd>
        <dt>Tanggal registrasi</dt><dd>${fmtTgl(r.tgl_registrasi)}</dd>
        <dt>Tanggal pendampingan</dt><dd>${fmtTgl(r.tgl_pendampingan)}</dd>
        ${baris('Asal permintaan', r.asal_permintaan)}
        ${baris('Pasal & tindak pidana', [r.tindak_pidana, r.pasal ? 'Pasal ' + r.pasal : '', r.uu_kuhp].filter(Boolean).join(' — '))}
        ${r.perkara_utama ? baris('Perkara utama/juncto (data lama)', r.perkara_utama) : ''}
        ${baris('Nama penyidik', r.nama_penyidik)}
        ${baris('Nama jaksa', r.nama_jaksa)}
        ${baris('Nama hakim', r.nama_hakim)}
        ${baris('Hasil pendampingan', r.hasil)}
        ${baris('File berita acara / kesepakatan', r.file_berita_acara)}
        ${baris('No SK / penetapan / putusan (catatan berkas)', r.no_sk)}
        ${baris('File penetapan', r.file_penetapan)}
        ${baris('PK', r.pk_nama || 'PK belum tertaut')}
      </dl>
      ${(ME && (ME.peran === 'PK' || bisaBagianRegistrasi())) ? `<div class="divider"></div><h3>Catat Pelaksanaan</h3>
      <label>Hasil pendampingan (wajib bila menyatakan Selesai)</label><textarea id="pendHasil" rows="2" placeholder="Isi hasil untuk menyatakan Selesai; kosongkan bila masih Berjalan">${esc(r.hasil || '')}</textarea>
      <label>Tanggal pendampingan (wajib bila hasil diisi)</label><input id="pendTglHasil" type="date" value="${esc(r.tgl_pendampingan || '')}">
      <p><button class="primary sm" onclick="submitPendampinganHasil(${r.id})">Simpan Pelaksanaan</button></p>` : ''}`,
      `<button class="ghost" onclick="closeModal()">Tutup</button>${bisaArsip() ? `<button class="ghost" onclick="closeModal(); openArsipModal('pendampingan', ${r.id}, '${esc(r.no_register || 'Pendampingan')}', 'pendampingan')">Arsipkan</button>` : ''}<button class="primary" onclick="closeModal(); show('profil',${r.klien_id})">Profil Klien 360 →</button>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function submitPendampinganHasil(id) {
  const hasil = document.getElementById('pendHasil').value.trim();
  const tgl = document.getElementById('pendTglHasil').value || null;
  try {
    const d = await api('/api/pendampingan/' + id, { method: 'PUT', body: JSON.stringify({ hasil: hasil || null, tgl_pendampingan: tgl }) });
    closeModal(); toast('Pelaksanaan pendampingan tercatat — status ' + d.status + '.');
    if (CUR_VIEW === 'pendampingan') loadPendampinganList();
    else if (CUR_VIEW === 'profil' && CUR_KLIEN) await profil(CUR_KLIEN.id);
  } catch (e) { toast(e.message, 'err'); }
}
function pendampinganSectionHTML(k) {
  const daftar = k.pendampingan || [];
  return `
    <div class="card-head"><h3>Pendampingan</h3>${bisaBagianRegistrasi() ? `<button class="primary sm noprint" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button>` : ''}</div>
    ${daftar.length ? daftar.map(r => `<div class="list-row"><div class="grow"><b>${esc(r.no_register || 'Tanpa nomor')}</b> <span class="badge ${r.status === 'Selesai' ? '' : 'warn'}">${esc(r.status)}</span><div class="meta">${esc(r.jenis_label || JENIS_PENDAMPINGAN_LABEL[r.jenis] || r.jenis)} • ${fmtTgl(r.tgl_pendampingan || r.tgl_registrasi)} • PK: ${esc(r.pk_nama || 'PK belum tertaut')}${r.asal_permintaan ? ' • ' + esc(r.asal_permintaan) : ''}</div>${r.hasil ? `<div class="meta"><b>Hasil:</b> ${esc(r.hasil)}</div>` : ''}</div><div class="btn-row"><button class="ghost sm noprint" onclick="openPendampinganDetail(${r.id})">Lihat</button>${bisaArsip() ? `<button class="ghost sm noprint" onclick="openArsipModal('pendampingan', ${r.id}, '${esc(r.no_register || 'Pendampingan')}', 'profil')">Arsipkan</button>` : ''}</div></div>`).join('')
      : emptyState('🤝', 'Belum ada pendampingan', 'Pendampingan lahir dari Assign Layanan wizard Registrasi (Kepolisian, Kejaksaan, Pengadilan, termasuk Diversi).', '')}`;
}

/* ---------- 2. Sidang TPP ---------- */
const SIDANG = { page: 1, limit: 20, q: '', status: '' };
let SIDANG_ROWS = [], SIDANG_CUR = null;
const SIDANG_STATUSES = ['Terjadwal', 'Berlangsung', 'Selesai', 'Ditunda'];
// v1.52 — "Selesai" selalu berobjek; status sidang turunan keputusan peserta.
function sidangStatusLabel(st) { return st === 'Selesai' ? 'Sidang Selesai' : (st || 'Terjadwal'); }
/* ---------- Badge pengiriman Srikandi: hanya modal Tugas Saya PK (v1.78: menu Sidang TPP tidak menampilkan status Srikandi sama sekali) ---------- */
function finalisasiBadge(status) {
  if (!status) return '<span class="badge warn">Belum Dikirim via Srikandi</span>';
  if (status === 'SELESAI') return '<span class="badge">Pengiriman Srikandi Selesai ✓</span>';
  if (status === 'DIKIRIM_SRIKANDI') return '<span class="badge info">Dikirim via Srikandi</span>';
  if (status === 'MENUNGGU_TTD') return '<span class="badge gold">Menunggu TTD Kepala</span>';
  return '<span class="badge warn">Draf Pengiriman Srikandi</span>';
}
// v1.79 — satu menu Sidang TPP bertab Antrean | Jadwal & Hasil.
// Tab yang tidak boleh dilihat peran ini tidak dirender; tab yang
// diminta tetapi tidak boleh dilihat jatuh ke tab lain yang boleh.
async function renderSidang(v, tabDiminta) {
  SIDANG_DETAIL_ID = null;
  const bolehAntrean = bisaLihatTabAntreanSidang();
  const bolehJadwal = bisaLihatTabJadwalSidang();
  let tab = tabDiminta === 'jadwal' ? 'jadwal' : 'antrean';
  if (tab === 'antrean' && !bolehAntrean && bolehJadwal) tab = 'jadwal';
  if (tab === 'jadwal' && !bolehJadwal && bolehAntrean) tab = 'antrean';
  SIDANG_TAB = tab;
  setPage('Sidang TPP', tab === 'jadwal' ? 'Jadwal & Hasil — jadwal, peserta & keputusan' : 'Antrean — Layak anev, belum terdaftar ke jadwal');
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Sidang TPP</h2><p class="muted" style="margin:0">${tab === 'jadwal'
      ? 'Jadwal oleh Operator TPP; PK mendaftar Litmas lulus anev. Keputusan dicatat Operator per peserta.'
      : 'Kasus yang sudah <b>Layak Sidang</b> dan belum didaftarkan ke jadwal. Jadwal dibuat <b>Operator Sidang TPP</b>; PK mendaftarkan Litmas lulus anev caseload-nya ke jadwal pilihan.'}</p></div>
    ${adalahOperatorTppUI() ? '<button class="gold" onclick="openSidangModal()">+ Buat Jadwal Sidang TPP</button>' : ''}</div>
    <div class="tabs noprint" role="tablist" aria-label="Sidang TPP" style="margin-top:12px">${bolehAntrean ? `<button type="button" role="tab" aria-selected="${tab === 'antrean'}" class="${tab === 'antrean' ? 'active' : ''}" onclick="gantiTabSidang('antrean')">Antrean</button>` : ''}${bolehJadwal ? `<button type="button" role="tab" aria-selected="${tab === 'jadwal'}" class="${tab === 'jadwal' ? 'active' : ''}" onclick="gantiTabSidang('jadwal')">Jadwal &amp; Hasil</button>` : ''}</div>
    <div id="sidangTabIsi">${skeletonSection('tabel')}</div>
  </div>`;
  const isi = (v.querySelector && v.querySelector('#sidangTabIsi')) || document.getElementById('sidangTabIsi');
  if (!isi) return;
  if (!bolehAntrean && !bolehJadwal) { isi.innerHTML = '<div class="alert">Menu Sidang TPP di luar hak akses peran Anda.</div>'; return; }
  if (tab === 'antrean') { await renderAntrianTPP(isi); return; }
  isi.innerHTML = `
    <div id="antreanSidangCard">${skeletonSection('panel')}</div>
    <div class="toolbar">
      <div class="search"><input id="sdQ" placeholder="Cari no sidang / ketua / tempat…" value="${esc(SIDANG.q)}" oninput="SIDANG.q=this.value; debounced('sidang', ()=>{SIDANG.page=1; loadSidangList();})"></div>
      <select onchange="SIDANG.status=this.value; SIDANG.page=1; loadSidangList()"><option value="">Semua status</option>${SIDANG_STATUSES.map(s => `<option value="${s}" ${SIDANG.status === s ? 'selected' : ''}>${sidangStatusLabel(s)}</option>`).join('')}</select>
    </div>
    <div id="sidangList">${skeletonSection('tabel')}</div>`;
  loadSidangAntreanCard();
  loadSidangList();
}
// v1.11 — kartu pengingat antrean sidang TPP di atas daftar sidang.
async function loadSidangAntreanCard() {
  const el = document.getElementById('antreanSidangCard'); if (!el) return;
  try {
    const rows = await api('/api/antrian-tpp');
    if (!rows.length) { el.innerHTML = ''; return; } // v2.05 skeleton dibersihkan
    el.innerHTML = `<div class="notice" style="margin-top:12px"><b>${rows.length} kasus dalam Antrean Sidang TPP</b> (sudah Layak Sidang) — PK mendaftarkan ke jadwal pilihan Operator TPP. <button class="linklike" onclick="gantiTabSidang('antrean')">Buka tab Antrean →</button></div>`;
  } catch (e) { el.innerHTML = ''; /* abaikan — kartu antrean tidak wajib; skeleton v2.05 dibersihkan */ }
}
async function loadSidangList() {
  const el = $('#sidangList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(SIDANG.page), limit: String(SIDANG.limit) });
  if (SIDANG.q) qs.set('q', SIDANG.q);
  if (SIDANG.status) qs.set('status', SIDANG.status);
  try {
    const d = await api('/api/sidang?' + qs.toString());
    const pg = pagedRows(d);
    SIDANG_ROWS = pg.rows; SIDANG.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('⚖️', 'Belum ada sidang', 'Sidang Litmas dijadwalkan dari Antrean Sidang TPP (Litmas lolos anev). Sidang manual hanya gabungan / izin / pencabutan.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No Sidang</th><th>Tanggal</th><th>Tempat</th><th>Ketua</th><th>Status</th><th>Peserta</th><th></th></tr></thead><tbody>
    ${pg.rows.map(s => `<tr class="clickable" onclick="show('sidang', ${s.id})">
      <td><b>${esc(s.no_sidang || '-')}</b></td><td>${fmtTgl(s.tanggal)}${s.waktu ? '<br><span class="muted small">' + esc(s.waktu) + ' WIB</span>' : ''}</td><td>${esc(s.tempat || '-')}${s.keterangan ? '<br><span class="muted small">' + esc(s.keterangan) + '</span>' : ''}</td><td>${esc(s.ketua || '-')}</td>
      <td><span class="badge ${s.status === 'Selesai' ? '' : s.status === 'Berlangsung' ? 'info' : 'gold'}">${esc(sidangStatusLabel(s.status))}</span><div class="meta">${esc(s.jenis_sidang_label || 'Sidang Litmas (Antrean)')}</div><div class="meta">${esc(s.pendaftaran_label || '')}</div></td>
      <td>${s.jumlah_peserta || 0} klien</td><td><button class="primary sm" onclick="event.stopPropagation(); show('sidang', ${s.id})">Lihat →</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'sidang')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat sidang: ${esc(e.message)}</div>`; }
}
function openSidangModal() {
  openModal('Buat Jadwal Sidang TPP',
    `<form id="sidangForm" onsubmit="event.preventDefault(); submitSidang()">
      <p class="muted small">PK mendaftar Litmas lulus anev; pendaftaran tutup otomatis saat sidang.</p>
      <label>Jenis sidang <span class="req">*</span></label><select id="mSdJenis"><option value="LITMAS">Sidang Litmas</option><option value="GABUNGAN">Sidang Gabungan</option><option value="IZIN">Sidang Izin</option><option value="PENCABUTAN">Sidang Pencabutan</option></select>
      <label>No sidang (kosong = dibuat otomatis)</label><input id="mSdNo" placeholder="cth: TPP-2027-012">
      <label>Tanggal sidang <span class="req">*</span></label><input id="mSdTgl" type="date" value="${hariIniLokalISO()}" required>
      <label>Waktu sidang <span class="req">*</span></label><input id="mSdWaktu" type="time" value="09:00" required>
      <label>Tempat / ruang <span class="req">*</span></label><input id="mSdTempat" placeholder="cth: Ruang Sidang TPP ${esc(INST.nama_singkat)}" required>
      <label>Keterangan</label><textarea id="mSdKeterangan" rows="2" placeholder="Keterangan jadwal (bila ada)…"></textarea>
      <label>Ketua sidang</label><input id="mSdKetua" placeholder="cth: Kepala Bapas">
      <label>Peserta sidang</label><textarea id="mSdPeserta" rows="2" placeholder="cth: Kasi BKD, Kasubsi Bimkemas, PK"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('sidangForm').requestSubmit()">Buat Jadwal</button>`);
}
async function submitSidang() {
  const body = { jenis_sidang: $('#mSdJenis').value, no_sidang: $('#mSdNo').value.trim() || undefined,
    tanggal: $('#mSdTgl').value, waktu: $('#mSdWaktu').value, tempat: $('#mSdTempat').value.trim(),
    keterangan: $('#mSdKeterangan').value.trim(), ketua: $('#mSdKetua').value.trim(), peserta: $('#mSdPeserta').value.trim() };
  if (!body.tanggal || !body.waktu || !body.tempat) { toast('Tanggal, waktu, dan tempat/ruang sidang wajib diisi.', 'err'); return; }
  try {
    const d = await api('/api/sidang', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Jadwal Sidang TPP dibuat — pendaftaran terbuka.');
    show('sidang', d.id);
  } catch (e) { toast(e.message, 'err'); }
}
async function tutupBukaPendaftaran(sidangId, aksi) {
  try {
    const d = await api('/api/sidang/' + sidangId + '/pendaftaran/' + aksi,
      { method: 'POST', body: JSON.stringify({}) });
    toast(d.pendaftaran_label || 'Pendaftaran diperbarui.');
    if (CUR_VIEW === 'sidang' && SIDANG_DETAIL_ID) await renderSidangDetail($('#appView'), sidangId);
    else if (CUR_VIEW === 'sidang') await renderSidang($('#appView'), SIDANG_TAB);
  } catch (e) { toast(e.message, 'err'); }
}
async function renderSidangDetail(v, id) {
  SIDANG_DETAIL_ID = id;
  v.innerHTML = skeleton(3, false, 'detail');
  // v1.78 — segarkan fungsi tugas: Operator TPP yang baru diberi
  // fungsi oleh Admin TU saat sesi berjalan langsung melihat
  // tombol Submit Keputusan tanpa login ulang (FUNGSI_SAYA lama
  // hanya dimuat sekali saat start).
  await loadFungsiSaya();
  let s;
  try { s = await api('/api/sidang/' + id); SIDANG_CUR = s; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat sidang: ${esc(e.message)}</div><p><button class="ghost" onclick="show('sidang', 'jadwal', {kembali:true})">← Kembali ke Jadwal &amp; Hasil</button></p>`; return; }
  setPage('Sidang TPP — ' + (s.no_sidang || '#' + s.id), 'Peserta, keputusan & berita acara');
  v.innerHTML = `
  <div class="card anim-in-1">
    <button class="ghost sm noprint" onclick="show('sidang', 'jadwal', {kembali:true})">← Kembali ke Jadwal &amp; Hasil</button>
    <div class="notice" style="margin-top:12px"><b>Keputusan Sidang TPP diputuskan oleh pejabat berwenang dalam sidang;</b> MONALISA hanya mencatat keputusan dan menindaklanjutinya secara administratif.</div>
    <dl class="kv" style="margin-top:14px">
      <dt>No sidang</dt><dd><b>${esc(s.no_sidang || '-')}</b></dd>
      <dt>Tanggal / waktu</dt><dd>${fmtTgl(s.tanggal)}${s.waktu ? ' • ' + esc(s.waktu) + ' WIB' : ''}</dd>
      <dt>Tempat / ruang</dt><dd>${esc(s.tempat || '-')}</dd>
      ${s.keterangan ? `<dt>Keterangan</dt><dd>${esc(s.keterangan)}</dd>` : ''}
      <dt>Pendaftaran peserta</dt><dd><b>${esc(s.pendaftaran_label || '-')}</b>${s.pendaftaran_catatan ? ' — ' + esc(s.pendaftaran_catatan) : ''}</dd>
      <dt>Ketua</dt><dd>${esc(s.ketua || '-')}</dd>
      <dt>Peserta</dt><dd>${esc(s.peserta || '-')}</dd>
      <dt>Jenis sidang</dt><dd>${esc(s.jenis_sidang_label || 'Sidang Litmas (Antrean)')}</dd>
      <dt>Status sidang</dt><dd><span class="badge ${s.status === 'Selesai' ? '' : s.status === 'Berlangsung' ? 'info' : 'gold'}">${esc(sidangStatusLabel(s.status))}</span> <span class="muted small">berubah otomatis dari keputusan peserta — Sidang Selesai begitu semua peserta diputuskan</span></dd></dl>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Peserta terdaftar (${s.jumlah_peserta ?? (s.items || []).length})</h3>
    <div class="btn-row">
      ${adalahOperatorTppUI() && s.pendaftaran_terbuka ? `<button class="ghost sm" onclick="tutupBukaPendaftaran(${s.id}, 'tutup')">Tutup Pendaftaran</button>` : ''}
      ${adalahOperatorTppUI() && !s.pendaftaran_terbuka ? `<button class="ghost sm" onclick="tutupBukaPendaftaran(${s.id}, 'buka')">Buka Lagi Pendaftaran</button>` : ''}
      ${(!ME || ME.peran !== 'PK' || adalahOperatorTppUI() || (s.items || []).length) ? `${tombolPreviewHTML('/api/sidang/' + s.id + '/laporan', '🖨 Laporan Sidang', 'Laporan Sidang TPP', 'ghost sm', 'laporan-sidang-tpp-' + s.id + '.html')}
      ${tombolPreviewHTML('/api/sidang/' + s.id + '/laporan?unduh=1', '⬇ Unduh Laporan', 'Laporan Sidang TPP', 'ghost sm')}` : ''}
      ${s.pendaftaran_terbuka ? `<button class="primary sm" onclick="openAjukanKlienModal(${s.id})">+ Daftarkan dari Antrean</button>` : ''}
    </div></div>
    <p class="muted small">Hasil sidang tiap peserta tampil di kolom <b>Hasil Sidang</b>. Keputusan dicatat <b>Operator Sidang TPP/Admin TU</b> per peserta sesuai hasil sidang manusia (tombol Submit Keputusan) — penulis tidak mencatat keputusan kliennya sendiri.</p>
    ${(s.items || []).length ? `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>No Permintaan Litmas</th><th>Hasil Sidang</th><th>Catatan Keputusan</th><th></th></tr></thead><tbody>
    ${s.items.map(it => { const diputuskan = ['Disetujui', 'Ditolak', 'Perlu Perbaikan'].includes(it.keputusan); return `<tr>
      <td><button class="linklike" onclick="show('profil',${it.klien_id})">${esc(it.klien_nama)}</button>${it.jenis_usulan ? '<br><span class="muted small">Usulan ' + esc(it.jenis_usulan) + (it.asal_permohonan ? ' • asal ' + esc(it.asal_permohonan) : '') + '</span>' : ''}${it.tingkat_risiko ? '<br>' + risikoBadge(it.tingkat_risiko) : ''}</td>
      <td>${esc(it.litmas_no || it.no_permintaan || '-')}</td>
      <td>${diputuskan ? keputusanBadge(it.keputusan) : '<span class="badge warn">Belum diputus</span>'}${it.tanggal_keputusan ? '<br><span class="muted small">' + fmtTgl(it.tanggal_keputusan) + '</span>' : ''}${it.tindak_lanjut ? '<br><span class="muted small">Tindak lanjut: ' + esc(it.tindak_lanjut) + '</span>' : ''}</td>
      <td class="small">${it.catatan_keputusan ? esc(it.catatan_keputusan) : '<span class="muted">' + (diputuskan ? 'Tanpa catatan keputusan' : 'Belum ada catatan keputusan') + '</span>'}</td>
      <td>${keteranganKeputusanPesertaHTML(it, s)}<div class="btn-row">${bisaPutuskanSidangUI(it, s) ? `<button class="primary sm" onclick="openKeputusanModal(${s.id}, ${it.id})">${diputuskan ? 'Ubah Keputusan' : 'Submit Keputusan'}</button>` : ''}${tombolPreviewHTML('/api/sidang/' + s.id + '/laporan?sidang_klien_id=' + it.id, 'Laporan Peserta', 'Laporan Peserta Sidang TPP — ' + (it.klien_nama || ''), 'ghost sm', 'laporan-sidang-tpp-' + s.id + '-peserta-' + it.id + '.html')}</div></td></tr>`; }).join('')}
    </tbody></table></div>` : (s.jumlah_peserta
      ? emptyState('👥', 'Peserta caseload Anda belum terdaftar', 'Jadwal ini sudah berpeserta, tetapi belum ada peserta caseload Anda. Daftarkan Litmas lulus anev Anda dari Antrean Sidang TPP.')
      : emptyState('👥', 'Belum ada klien diajukan', 'Peserta Litmas hanya dari Antrean Sidang TPP (sudah Layak Sidang).'))}
  </div>
  <div class="card anim-in-3">
    <h3>Berita Acara Sidang</h3>
    ${beritaAcaraSidangHTML(s)}
  </div>`;
}
// v1.81 — Berita Acara Sidang khusus Operator Sidang TPP yang
// menulis/mengedit (Admin TU cadangan operator); PK peserta mengisi
// absensi: Hadir = tanggapan (v2.08: tanpa tanda tangan canvas
// per sidang — spesimen Profil Saya tertempel di Berita Acara/
// rekap), Tidak Hadir = alasan tanpa tanggapan/TTD; Operator
// merekap absensi seluruh PK
// peserta (tabel + cetak), pejabat/Kepala baca-saja. Penentu field
// server boleh_ubah_berita_acara/boleh_tanggapan_pk/rekap_absensi_pk
// (gerbang yang sama dengan server), lokal hanya cadangan lama.
function beritaAcaraSidangHTML(s) {
  const bolehUbah = (s.boleh_ubah_berita_acara !== undefined
    && s.boleh_ubah_berita_acara !== null)
    ? !!Number(s.boleh_ubah_berita_acara) : bisaUbahSidangUI();
  const bolehTanggapan = !!Number(s.boleh_tanggapan_pk);
  if (s.berita_acara_tersembunyi) {
    return '<p class="muted">Berita acara tampil untuk Operator TPP, pejabat, dan PK peserta caseload pada jadwal ini.</p>';
  }
  const ba = bolehUbah
    ? `<textarea id="sdBA" rows="5" placeholder="Ringkasan jalannya sidang, daftar hadir, dan keputusan yang diambil…">${esc(s.berita_acara || '')}</textarea>
       <p><button class="primary" onclick="saveBeritaAcara(${s.id})">Simpan Berita Acara</button></p>`
    : (s.berita_acara
      ? `<div class="perb-legacy">${esc(s.berita_acara)}</div>`
      : '<p class="muted">Berita acara belum ditulis Operator Sidang TPP.</p>')
      + '<p class="muted small">Berita acara ditulis/diedit khusus <b>Operator Sidang TPP</b>'
      + (bolehTanggapan
        ? ' — Anda sebagai PK peserta mengisi absensi + tanggapan di bawah ini.'
        : ' — tampilan baca-saja.') + '</p>';
  // Rekap absensi seluruh PK peserta: Operator/Admin TU/pejabat/
  // Kepala (PK peserta non-Operator hanya form barisnya sendiri).
  const lihatRekap = bolehUbah || (ME && ME.peran !== 'PK');
  const rekap = s.rekap_absensi_pk || [];
  const rekapHTML = lihatRekap
    ? `<div class="section-label">Rekap Absensi Peserta Sidang TPP — Seluruh PK</div>
       <p class="btn-row">${tombolPreviewHTML('/api/sidang/' + s.id + '/rekap-absensi-pk', '🖨 Cetak Rekap Absensi', 'Rekap Absensi Sidang TPP', 'ghost sm', 'rekap-absensi-sidang-tpp-' + s.id + '.html')}
       ${tombolPreviewHTML('/api/sidang/' + s.id + '/rekap-absensi-pk?unduh=1', '⬇ Unduh Rekap', 'Rekap Absensi Sidang TPP', 'ghost sm')}</p>`
      + (rekap.length
        ? `<div class="table-wrap"><table><thead><tr><th>No</th><th>PK Peserta</th><th>Kehadiran</th><th>Tanggapan / Alasan Tidak Hadir</th><th>Tanda Tangan</th><th>Diisi</th></tr></thead><tbody>
           ${rekap.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.pk_nama || 'PK')}</b></td>
             <td>${r.status_absensi === 'Hadir' ? '<span class="badge">Hadir</span>'
               : r.status_absensi === 'Tidak Hadir' ? '<span class="badge danger">Tidak Hadir</span>'
               : '<span class="badge warn">Belum mengisi</span>'}</td>
             <td style="white-space:pre-wrap">${esc(r.status_absensi === 'Hadir' ? (r.tanggapan || '-')
               : r.status_absensi === 'Tidak Hadir' ? ('Alasan: ' + (r.alasan_tidak_hadir || '-'))
               : 'Belum mengisi absensi/tanggapan')}</td>
             <td>${r.status_absensi === 'Hadir' && r.tanda_tangan ? `<img src="${esc(r.tanda_tangan)}" alt="Tanda tangan ${esc(r.pk_nama || 'PK')}" style="max-width:150px;max-height:64px;background:#fff">` : '-'}</td>
             <td class="small">${esc(String(r.updated_at || '-').slice(0, 16))}</td></tr>`).join('')}
           </tbody></table></div>`
        : '<p class="muted">Belum ada PK peserta pada jadwal ini.</p>')
    : '';
  const kehadiranSaya = s.kehadiran_saya || 'Hadir';
  const formTanggapan = bolehTanggapan
    ? `<div class="section-label">Absensi &amp; Tanggapan Anda sebagai PK Peserta</div>
       <label>Kehadiran <span class="req">*</span></label>
       <select id="sdKehadiranPk" onchange="gantiKehadiranPk()">
         <option ${kehadiranSaya === 'Hadir' ? 'selected' : ''}>Hadir</option>
         <option ${kehadiranSaya === 'Tidak Hadir' ? 'selected' : ''}>Tidak Hadir</option>
       </select>
       <div id="sdHadirPk" ${kehadiranSaya === 'Tidak Hadir' ? 'style="display:none"' : ''}>
         <label>Tanggapan atas berita acara <span class="req">*</span></label>
         <textarea id="sdTanggapanPk" rows="4" maxlength="5000" placeholder="Tanggapan atas berita acara sidang ini…">${esc(s.tanggapan_saya || '')}</textarea>
         <p class="muted small">${ME && ME.spesimen_ttd_url
          ? 'Tanda tangan tidak perlu digambar lagi di sini — spesimen tanda tangan dari Profil Saya tertempel di Berita Acara &amp; rekap absensi.'
          : 'Tanda tangan memakai spesimen dari Profil Saya — Anda belum punya spesimen, buat dulu lewat menu Profil (klik nama Anda di pojok kanan atas) supaya tertempel di Berita Acara &amp; rekap absensi.'}</p>
       </div>
       <div id="sdTidakHadirPk" ${kehadiranSaya === 'Tidak Hadir' ? '' : 'style="display:none"'}>
         <label>Alasan tidak hadir <span class="req">*</span></label>
         <textarea id="sdAlasanPk" rows="3" maxlength="5000" placeholder="Alasan tidak hadir sidang…">${esc(s.alasan_tidak_hadir_saya || '')}</textarea>
         <p class="muted small">Tidak Hadir: tanpa tanggapan dan tanpa tanda tangan.</p>
       </div>
       <p><button class="primary" onclick="saveTanggapanPk(${s.id})">Simpan Absensi &amp; Tanggapan</button></p>`
    : '';
  return ba + rekapHTML + formTanggapan;
}
function gantiKehadiranPk() {
  const hadir = ($('#sdKehadiranPk') || {}).value !== 'Tidak Hadir';
  const dH = document.getElementById('sdHadirPk');
  const dT = document.getElementById('sdTidakHadirPk');
  if (dH) dH.style.display = hadir ? '' : 'none';
  if (dT) dT.style.display = hadir ? 'none' : '';
}
async function saveBeritaAcara(id) {
  try { await api('/api/sidang/' + id, { method: 'PUT', body: JSON.stringify({ berita_acara: $('#sdBA').value }) }); toast('Berita acara tersimpan.'); }
  catch (e) { toast(e.message, 'err'); }
}
async function saveTanggapanPk(id) {
  const kehadiran = ($('#sdKehadiranPk') || {}).value || 'Hadir';
  // v2.08 — tanpa tanda tangan canvas per sidang; spesimen
  // Profil Saya yang tertempel di Berita Acara/rekap.
  const body = { kehadiran, tanggapan: '', alasan_tidak_hadir: '' };
  if (kehadiran === 'Hadir') {
    body.tanggapan = ($('#sdTanggapanPk') || {}).value || '';
    if (!body.tanggapan.trim()) { toast('PK yang Hadir wajib mengisi tanggapan.', 'err'); return; }
  } else {
    body.alasan_tidak_hadir = ($('#sdAlasanPk') || {}).value || '';
    if (!body.alasan_tidak_hadir.trim()) { toast('PK yang Tidak Hadir wajib menulis alasan.', 'err'); return; }
  }
  try {
    await api('/api/sidang/' + id + '/tanggapan-pk',
      { method: 'PUT', body: JSON.stringify(body) });
    toast('Absensi & tanggapan tersimpan.');
    if (CUR_VIEW === 'sidang' && SIDANG_DETAIL_ID) await renderSidangDetail($('#appView'), id);
  } catch (e) { toast(e.message, 'err'); }
}
async function openAjukanKlienModal(sidangId) {
  openModal('Daftarkan Peserta Sidang TPP',
    `<form id="ajukanForm" onsubmit="event.preventDefault(); submitAjukanKlien(${sidangId})">
      <p class="muted small">Peserta hanya Litmas <b>lulus anev</b> dari Antrean Sidang TPP${modeSimulasi() ? ' (Mode Simulasi: semua tahun wajib lulus anev nyata)' : ' (historis pasif dianggap lulus; episode aktif wajib Layak nyata)'}. PK hanya mendaftarkan Litmas caseload sendiri; satu Litmas satu pendaftaran.</p>
      <label>Kasus dalam antrean <span class="req">*</span></label>
      <select id="ajkSel" onchange="isiFormDaftarSidang()" style="margin-top:8px"><option value="">— Memuat antrean… —</option></select>
      <label>Jenis usulan <span class="muted small">(otomatis dari registrasi)</span></label><input id="ajkJenisUsulan" readonly>
      <label>Asal permohonan <span class="muted small">(otomatis dari registrasi)</span></label><input id="ajkAsal" readonly>
      <label>Rekomendasi PK</label><textarea id="ajkRekomendasi" rows="2"></textarea>
      <label>Deskripsi usulan</label><textarea id="ajkDeskripsi" rows="2" placeholder="Ringkasan usulan untuk sidang…"></textarea>
      <label>Kelengkapan berkas</label><select id="ajkKelengkapan"><option value="">— Pilih —</option><option>Lengkap</option><option>Belum Lengkap</option></select>
      <label>Tingkat risiko</label><select id="ajkRisiko"><option value="">— Pilih —</option><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select>
      <p class="hint">Belum ada di antrean? Selesaikan Litmas berbukti lalu lolos anev dulu — kasusnya masuk antrean otomatis.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('ajukanForm').requestSubmit()">Daftarkan ke Jadwal Ini</button>`);
  try {
    const rows = await api('/api/antrian-tpp');
    const sel = $('#ajkSel'); if (!sel) return;
    AJK_ROWS = rows;
    sel.innerHTML = rows.length
      ? rows.map(r => `<option value="${r.litmas_id}">${esc(r.klien_nama || '')} — ${esc(r.litmas_no || '')} (${esc(r.litmas_jenis || 'Litmas')}) — PK: ${esc(r.pk_nama || '-')}</option>`).join('')
      : '<option value="">— Antrean kosong: belum ada Litmas lolos anev yang menunggu sidang —</option>';
    isiFormDaftarSidang();
  } catch (e) { toast(e.message, 'err'); }
}
let AJK_ROWS = [];
function isiFormDaftarSidang() {
  const sel = document.getElementById('ajkSel');
  const r = AJK_ROWS.find(x => String(x.litmas_id) === String(sel && sel.value));
  if (!r) return;
  const isi = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  isi('ajkJenisUsulan', r.litmas_jenis);
  isi('ajkAsal', r.litmas_pemohon);
  isi('ajkRekomendasi', r.litmas_rekomendasi);
  isi('ajkKelengkapan', r.litmas_kelengkapan);
  isi('ajkRisiko', r.tingkat_risiko || r.klien_asesmen_risiko);
}
async function submitAjukanKlien(sidangId) {
  const litmasId = $('#ajkSel').value;
  if (!litmasId) { toast('Pilih kasus dari Antrean Sidang TPP dulu.', 'err'); return; }
  // v1.77: jenis usulan + asal permohonan otomatis dari registrasi
  // di server — form tidak mengirimnya lagi.
  const body = { litmas_id: Number(litmasId),
    rekomendasi: $('#ajkRekomendasi').value.trim(),
    deskripsi_usulan: $('#ajkDeskripsi').value.trim(),
    kelengkapan: $('#ajkKelengkapan').value,
    tingkat_risiko: $('#ajkRisiko').value || null };
  try {
    await api('/api/sidang/' + sidangId + '/klien', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Peserta terdaftar pada jadwal Sidang TPP ini.');
    if (CUR_VIEW !== 'sidang') return;
    await renderSidangDetail($('#appView'), sidangId);
  } catch (e) { toast(e.message, 'err'); }
}
function openKeputusanModal(sidangId, skId) {
  const it = (SIDANG_CUR && SIDANG_CUR.items || []).find(x => x.id === skId);
  if (!it) { toast('Peserta sidang tidak ditemukan.', 'err'); return; }
  openModal('Submit Keputusan Sidang — ' + (it.klien_nama || ''),
    `<form id="kepForm" onsubmit="event.preventDefault(); submitKeputusan(${sidangId}, ${skId})">
      <p class="muted small">Keputusan adalah <b>keputusan hasil sidang</b>; Operator Sidang TPP/Admin TU mencatatnya per peserta sesuai hasil sidang — sistem tidak memutuskan.</p>
      <label>Keputusan <span class="req">*</span></label><select id="mKepKeputusan">${['Diajukan', 'Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].map(k => `<option ${it.keputusan === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
      <label>Tanggal keputusan <span class="req">*</span></label><input id="mKepTanggal" type="date" value="${esc(it.tanggal_keputusan || (SIDANG_CUR && SIDANG_CUR.tanggal) || hariIniLokalISO())}" required>
      <label>Tindak lanjut</label><select id="mKepTindak"><option value="">— Pilih —</option>${['Program Aktif', 'Kembali ke PK'].map(t => `<option ${it.tindak_lanjut === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label>Catatan / alasan keputusan</label><textarea id="mKepCatatan" rows="3" placeholder="Alasan / pertimbangan sidang (wajib bila Ditolak / Perlu Perbaikan)…">${esc(it.catatan_keputusan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('kepForm').requestSubmit()">Simpan Keputusan</button>`);
}
async function submitKeputusan(sidangId, skId) {
  const body = { keputusan: $('#mKepKeputusan').value, tanggal_keputusan: $('#mKepTanggal').value,
    tindak_lanjut: $('#mKepTindak').value || null, catatan_keputusan: $('#mKepCatatan').value.trim() };
  if (!body.tanggal_keputusan) { toast('Tanggal keputusan wajib diisi.', 'err'); return; }
  if (['Ditolak', 'Perlu Perbaikan'].includes(body.keputusan) && !body.catatan_keputusan) {
    toast('Catatan/alasan wajib diisi bila Ditolak atau Perlu Perbaikan.', 'err'); return;
  }
  try {
    await api('/api/sidang-klien/' + skId, { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Keputusan sidang tercatat.');
    if (CUR_VIEW !== 'sidang') return;
    await renderSidangDetail($('#appView'), sidangId);
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- 3. Bimbingan Kerja ---------- */
const BIMKER = { klienId: '', progStatus: '', penStatus: '' };
let BIMKER_PROG_ROWS = [], BIMKER_PEN_ROWS = [];
async function renderBimker(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Bimbingan Kerja</h2><p class="muted" style="margin:0">Asesmen, program, penempatan, rekap mitra.</p></div>
    <button class="gold" onclick="openAsesmenModal()">+ Asesmen Kemandirian</button></div>
    <div class="section-label" style="margin-top:0">Asesmen kemandirian klien</div>
    ${klienPickerHTML('bkAs', 'Lihat asesmen klien', 'terdaftar_pembimbingan')}
    <p><button class="ghost" onclick="BIMKER.klienId=pickedKlien('bkAs'); loadBimkerAsesmen()">Tampilkan Asesmen</button>
    <button class="ghost" onclick="BIMKER.klienId=''; loadBimkerAsesmen()">Tampilkan asesmen terbaru (semua klien)</button></p>
    <div id="bimAsesmen">${skeletonSection('daftar')}</div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Program Pelatihan / Keterampilan</h3><button class="primary sm" onclick="openProgramKerjaModal()">+ Tambah Program</button></div>
    <div class="toolbar"><select onchange="BIMKER.progStatus=this.value; loadBimkerProgram()"><option value="">Semua status</option>${['Berjalan', 'Selesai', 'Berhenti'].map(s => `<option ${BIMKER.progStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="bimProgram">${skeletonSection('tabel')}</div>
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><h3>Penempatan Kerja / Usaha</h3><button class="primary sm" onclick="openPenempatanModal()">+ Tambah Penempatan</button></div>
    <div class="toolbar"><select onchange="BIMKER.penStatus=this.value; loadBimkerPenempatan()"><option value="">Semua status</option>${['Aktif', 'Selesai', 'Berhenti'].map(s => `<option ${BIMKER.penStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="bimPenempatan">${skeletonSection('tabel')}</div>
  </div>
  <div class="card anim-in-4"><div class="card-head"><h3>Rekap per Mitra</h3><span class="chip">Program • Penempatan • Kerja Sosial</span></div><div id="bimRekap">${skeletonSection('tabel')}</div></div>`;
  loadBimkerAsesmen(); loadBimkerProgram(); loadBimkerPenempatan(); loadBimkerRekap();
}
async function loadBimkerAsesmen() {
  const el = $('#bimAsesmen'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  try {
    const d = await api('/api/asesmen-kerja' + (BIMKER.klienId ? '?klien_id=' + BIMKER.klienId : ''));
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('🧰', 'Belum ada asesmen kerja', 'Tambah asesmen kemandirian untuk melihat keterampilan, minat, dan tingkat kemandirian klien.'); return; }
    el.innerHTML = rows.slice(0, 10).map(a => `<div class="list-row"><div class="avatar sm ${avClass(a.klien_nama)}">${initials(a.klien_nama)}</div><div class="grow"><b>${esc(a.klien_nama)}</b> — ${fmtTgl(a.tanggal)}<div class="meta">Keterampilan: ${esc(a.keterampilan || '-')} • Minat: ${esc(a.minat || '-')}</div>${a.catatan ? `<div class="meta">${esc(a.catatan)}</div>` : ''}</div><span class="badge ${a.tingkat_kemandirian === 'Mandiri' ? '' : a.tingkat_kemandirian === 'Cukup Mandiri' ? 'info' : 'warn'}">${esc(a.tingkat_kemandirian || '—')}</span></div>`).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat asesmen: ${esc(e.message)}</div>`; }
}
function openAsesmenModal() {
  openModal('Asesmen Kemandirian Kerja',
    `<form id="asesmenForm" onsubmit="event.preventDefault(); submitAsesmen()">
      ${klienPickerHTML('bkAsNew', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <label>Tanggal asesmen <span class="req">*</span></label><input id="mAsTgl" type="date" value="${todayISO(0)}" required>
      <label>Tingkat kemandirian</label><select id="mAsTingkat"><option>Belum Mandiri</option><option>Cukup Mandiri</option><option>Mandiri</option></select>
      <label>Keterampilan</label><input id="mAsKet" placeholder="cth: Barista dasar, las, menjahit">
      <label>Minat</label><input id="mAsMinat" placeholder="cth: Kuliner, otomotif">
      <label>Catatan</label><textarea id="mAsCatatan" rows="2"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('asesmenForm').requestSubmit()">Simpan Asesmen</button>`);
}
async function submitAsesmen() {
  const kid = pickedKlien('bkAsNew');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), tanggal: $('#mAsTgl').value, tingkat_kemandirian: $('#mAsTingkat').value, keterampilan: $('#mAsKet').value.trim(), minat: $('#mAsMinat').value.trim(), catatan: $('#mAsCatatan').value.trim() };
  if (!body.tanggal) { toast('Tanggal asesmen wajib diisi.', 'err'); return; }
  try { await api('/api/asesmen-kerja', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Asesmen kerja tersimpan.'); BIMKER.klienId = String(kid); loadBimkerAsesmen(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerProgram() {
  const el = $('#bimProgram'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  try {
    const d = await api('/api/program-kerja' + (BIMKER.progStatus ? '?status=' + encodeURIComponent(BIMKER.progStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    BIMKER_PROG_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('🎓', 'Belum ada program kerja', 'Tambah program pelatihan atau keterampilan untuk klien.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Program</th><th>Klien</th><th>Mitra</th><th>Jenis</th><th>Periode</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(p => `<tr><td><b>${esc(p.nama_program)}</b><br><span class="muted small">Penyelenggara: ${esc(p.penyelenggara || '-')}</span></td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama || '-')}</button></td>
      <td>${esc(p.mitra_nama || '-')}</td><td>${esc(p.jenis || '-')}</td>
      <td>${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_selesai)}</td>
      <td><span class="badge ${p.status === 'Berjalan' ? '' : p.status === 'Selesai' ? 'info' : 'slate'}">${esc(p.status)}</span></td>
      <td><button class="ghost sm" onclick="openProgramKerjaEditModal(${p.id})">Ubah Status</button></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat program: ${esc(e.message)}</div>`; }
}
function openProgramKerjaModal() {
  openModal('Tambah Program Kerja',
    `<form id="progForm" onsubmit="event.preventDefault(); submitProgramKerja()">
      ${klienPickerHTML('bkPr', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <label>Nama program <span class="req">*</span></label><input id="mPrNama" placeholder="cth: Pelatihan Barista" required>
      <div class="form-grid">
        <div><label>Mitra</label><select id="mPrMitra">${opt(REFS.mitra)}</select></div>
        <div><label>Jenis</label><input id="mPrJenis" placeholder="cth: Pelatihan Kerja"></div>
        <div><label>Penyelenggara</label><input id="mPrPenyelenggara" placeholder="cth: BLK ${esc(INST.kota)}"></div>
        <div><label>Tanggal mulai</label><input id="mPrMulai" type="date"></div>
        <div><label>Tanggal selesai</label><input id="mPrSelesai" type="date"></div>
      </div>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('progForm').requestSubmit()">Simpan Program</button>`);
}
async function submitProgramKerja() {
  const kid = pickedKlien('bkPr');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), nama_program: $('#mPrNama').value.trim(), mitra_id: $('#mPrMitra').value || null, jenis: $('#mPrJenis').value.trim(), penyelenggara: $('#mPrPenyelenggara').value.trim(), tgl_mulai: $('#mPrMulai').value || null, tgl_selesai: $('#mPrSelesai').value || null };
  if (!body.nama_program) { toast('Nama program wajib diisi.', 'err'); return; }
  try { await api('/api/program-kerja', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Program kerja ditambahkan.'); loadBimkerProgram(); }
  catch (e) { toast(e.message, 'err'); }
}
function openProgramKerjaEditModal(id) {
  const p = BIMKER_PROG_ROWS.find(x => x.id === id);
  if (!p) { toast('Program tidak ditemukan.', 'err'); return; }
  openModal('Ubah Status Program — ' + p.nama_program,
    `<form id="progEditForm" onsubmit="event.preventDefault(); submitProgramKerjaEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama || '-')}</b></p>
      <label>Status</label><select id="mPrEditStatus">${['Berjalan', 'Selesai', 'Berhenti'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label>Tanggal mulai</label><input id="mPrEditMulai" type="date" value="${esc(p.tgl_mulai || '')}">
      <label>Tanggal selesai</label><input id="mPrEditSelesai" type="date" value="${esc(p.tgl_selesai || '')}">
      <label>Penyelenggara</label><input id="mPrEditPenyelenggara" value="${esc(p.penyelenggara || '')}">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('progEditForm').requestSubmit()">Simpan</button>`);
}
async function submitProgramKerjaEdit(id) {
  const body = { status: $('#mPrEditStatus').value, tgl_mulai: $('#mPrEditMulai').value || null, tgl_selesai: $('#mPrEditSelesai').value || null, penyelenggara: $('#mPrEditPenyelenggara').value.trim() };
  try { await api('/api/program-kerja/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Program kerja diperbarui.'); loadBimkerProgram(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerPenempatan() {
  const el = $('#bimPenempatan'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  try {
    const d = await api('/api/penempatan' + (BIMKER.penStatus ? '?status=' + encodeURIComponent(BIMKER.penStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    BIMKER_PEN_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('💼', 'Belum ada penempatan', 'Tambah penempatan kerja atau usaha mandiri untuk klien.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Posisi</th><th>Klien</th><th>Mitra</th><th>Jenis</th><th>Mulai</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(p => `<tr><td><b>${esc(p.posisi)}</b>${p.catatan ? `<br><span class="muted small">${esc(p.catatan)}</span>` : ''}</td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama || '-')}</button></td>
      <td>${esc(p.mitra_nama || '-')}</td><td>${esc(p.jenis || '-')}</td><td>${fmtTgl(p.tgl_mulai)}</td>
      <td><span class="badge ${p.status === 'Aktif' ? '' : p.status === 'Selesai' ? 'info' : 'slate'}">${esc(p.status)}</span></td>
      <td><div class="btn-row"><button class="ghost sm" onclick="openMonitoringModal(${p.id})">Monitoring Penempatan</button><button class="ghost sm" onclick="openPenempatanEditModal(${p.id})">Ubah Status</button></div></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat penempatan: ${esc(e.message)}</div>`; }
}
function openPenempatanModal() {
  openModal('Tambah Penempatan Kerja / Usaha',
    `<form id="penForm" onsubmit="event.preventDefault(); submitPenempatan()">
      ${klienPickerHTML('bkPn', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <label>Posisi / jenis usaha <span class="req">*</span></label><input id="mPnPosisi" placeholder="cth: Asisten Barista / Warung Kelontong" required>
      <div class="form-grid">
        <div><label>Mitra (perusahaan / tempat usaha)</label><select id="mPnMitra">${opt(REFS.mitra)}</select></div>
        <div><label>Jenis</label><select id="mPnJenis"><option>Kerja</option><option>Usaha Mandiri</option></select></div>
        <div><label>Tanggal mulai</label><input id="mPnMulai" type="date" value="${todayISO(0)}"></div>
      </div>
      <label>Catatan</label><textarea id="mPnCatatan" rows="2"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penForm').requestSubmit()">Simpan Penempatan</button>`);
}
async function submitPenempatan() {
  const kid = pickedKlien('bkPn');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), mitra_id: $('#mPnMitra').value || null, posisi: $('#mPnPosisi').value.trim(), jenis: $('#mPnJenis').value, tgl_mulai: $('#mPnMulai').value || null, catatan: $('#mPnCatatan').value.trim() };
  if (!body.posisi) { toast('Posisi / jenis usaha wajib diisi.', 'err'); return; }
  try { await api('/api/penempatan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Penempatan ditambahkan.'); loadBimkerPenempatan(); }
  catch (e) { toast(e.message, 'err'); }
}
function openPenempatanEditModal(id) {
  const p = BIMKER_PEN_ROWS.find(x => x.id === id);
  if (!p) { toast('Penempatan tidak ditemukan.', 'err'); return; }
  openModal('Ubah Status Penempatan — ' + p.posisi,
    `<form id="penEditForm" onsubmit="event.preventDefault(); submitPenempatanEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama || '-')}</b></p>
      <label>Status</label><select id="mPnEditStatus">${['Aktif', 'Selesai', 'Berhenti'].map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <label>Tanggal selesai</label><input id="mPnEditSelesai" type="date" value="${esc(p.tgl_selesai || '')}">
      <label>Catatan</label><textarea id="mPnEditCatatan" rows="2">${esc(p.catatan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penEditForm').requestSubmit()">Simpan</button>`);
}
async function submitPenempatanEdit(id) {
  const body = { status: $('#mPnEditStatus').value, tgl_selesai: $('#mPnEditSelesai').value || null, catatan: $('#mPnEditCatatan').value.trim() };
  try { await api('/api/penempatan/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Penempatan diperbarui.'); loadBimkerPenempatan(); }
  catch (e) { toast(e.message, 'err'); }
}
async function openMonitoringModal(penId) {
  const _prow = BIMKER_PEN_ROWS.find(x => x.id === penId);
  const posisi = _prow ? _prow.posisi : '';
  let items = [];
  try { items = await api('/api/penempatan/' + penId + '/monitoring'); } catch (e) { toast(e.message, 'err'); return; }
  openModal('Monitoring Pasca-Penempatan — ' + posisi,
    `<div id="monList">${items.length ? items.map(m => `<div class="list-row"><div class="grow"><b>${fmtTgl(m.tanggal)}</b>${m.status ? ' • ' + esc(m.status) : ''}<div class="meta">${esc(m.catatan || 'Tanpa catatan')}</div><div class="meta">oleh ${esc(m.created_nama || '-')}</div></div></div>`).join('') : '<p class="muted">Belum ada monitoring untuk penempatan ini.</p>'}</div>
    <div class="divider"></div>
    <form id="monForm" onsubmit="event.preventDefault(); submitMonitoring(${penId})">
      <label>Tanggal monitoring <span class="req">*</span></label><input id="mMonTgl" type="date" value="${todayISO(0)}" required>
      <label>Status penempatan saat ini</label><input id="mMonStatus" placeholder="cth: Bekerja baik / Perlu pendampingan">
      <label>Catatan monitoring <span class="req">*</span></label><textarea id="mMonCatatan" rows="3" placeholder="Hasil kunjungan / komunikasi dengan pemberi kerja…" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button><button class="primary" onclick="document.getElementById('monForm').requestSubmit()">Simpan Monitoring</button>`);
}
async function submitMonitoring(penId) {
  const body = { tanggal: $('#mMonTgl').value, status: $('#mMonStatus').value.trim(), catatan: $('#mMonCatatan').value.trim() };
  if (!body.tanggal || !body.catatan) { toast('Tanggal dan catatan monitoring wajib diisi.', 'err'); return; }
  try {
    await api('/api/penempatan/' + penId + '/monitoring', { method: 'POST', body: JSON.stringify(body) });
    toast('Monitoring tersimpan.');
    closeModal(); openMonitoringModal(penId);
  } catch (e) { toast(e.message, 'err'); }
}
async function loadBimkerRekap() {
  const el = $('#bimRekap'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  try {
    const d = await api('/api/bimker/rekap-mitra');
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('🏢', 'Belum ada mitra', 'Mitra kerja sosial ditambahkan Admin TU.'); return; }
    const parts = rows.map(r => ({ label: r.mitra_nama || r.nama || '-', value: (r.jumlah_program_kerja ?? r.jml_program ?? 0) + (r.jumlah_penempatan ?? r.jml_penempatan ?? 0) + (r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0) }));
    const max = Math.max(...parts.map(p => p.value), 1);
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Mitra</th><th>Jenis</th><th>Program</th><th>Penempatan</th><th>Kerja Sosial</th><th>Total</th></tr></thead><tbody>
    ${rows.map(r => { const tot = (r.jumlah_program_kerja ?? r.jml_program ?? 0) + (r.jumlah_penempatan ?? r.jml_penempatan ?? 0) + (r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0);
      return `<tr><td><b>${esc(r.mitra_nama || r.nama || '-')}</b></td><td>${esc(r.jenis || '-')}</td><td>${r.jumlah_program_kerja ?? r.jml_program ?? 0}</td><td>${r.jumlah_penempatan ?? r.jml_penempatan ?? 0}</td><td>${r.jumlah_kerja_sosial ?? r.jml_kerja_sosial ?? 0}</td><td><b>${tot}</b></td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="section-label">Total keterlibatan per mitra</div>${barsHTML(parts, max)}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat rekap mitra: ${esc(e.message)}</div>`; }
}

/* ---------- 4. Pembimbingan ---------- */
const BIMB = { dari: todayISO(0), sampai: todayISO(6), pk_id: '', jenis: '' };
let BIMB_ROWS = [];
async function renderPembimbingan(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pembimbingan</h2><p class="muted" style="margin:0">Satu daftar jadwal manual + wajib lapor turunan bulanan (berikutnya 1 bulan dari wajib lapor terakhir tercatat, atau tanggal register/tanggal mulai; jatuh hari libur digeser ke hari kerja berikutnya). Tandai kehadiran &amp; catat hasil — tidak ada jadwal dobel.</p></div></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="bimbDari" value="${BIMB.dari}" onchange="BIMB.dari=this.value; loadPembimbinganList()"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="bimbSampai" value="${BIMB.sampai}" onchange="BIMB.sampai=this.value; loadPembimbinganList()"></div>
      <select onchange="BIMB.pk_id=this.value; loadPembimbinganList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(BIMB.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
      <select onchange="BIMB.jenis=this.value; loadPembimbinganList()"><option value="">Semua jenis</option>${JENIS_JADWAL.map(j => `<option value="${j}" ${BIMB.jenis === j ? 'selected' : ''}>${jenisJadwalLabel(j)}</option>`).join('')}</select>
    </div>
    <div id="bimbList">${skeletonSection('daftar')}</div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Evaluasi Berkala per Klien</h3><button class="primary sm" onclick="openEvaluasiModal()">+ Tambah Evaluasi</button></div>
    ${klienPickerHTML('evKlien', 'Pilih klien untuk melihat evaluasi', 'terdaftar_pembimbingan')}
    <p><button class="ghost" onclick="loadEvaluasiList()">Tampilkan Evaluasi</button></p>
    <div id="evalList"><p class="muted small">Pilih klien di atas, lalu tekan "Tampilkan Evaluasi".</p></div>
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><div><h3>Tim Pengawasan Pidana Kerja Sosial</h3><p class="muted" style="margin:0">Dugaan pelanggaran kerja sosial: tim → verifikasi maks 7 hari → Sidang TPP → rekomendasi Jaksa.</p></div>
    <button class="primary sm" onclick="openTimPengawasanModal()">+ Bentuk Tim Pengawasan</button></div>
    <div id="timList">${skeletonSection('daftar')}</div>
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><div><h3>After Care — Register Bimbingan Tambahan</h3><p class="muted" style="margin:0">Bimbingan tambahan maks 6 bulan, dikuatkan SK Kepala Bapas, PK sedapat mungkin yang menangani sejak awal.</p></div>
    ${bisaBagianRegistrasi() ? '<button class="gold" onclick="show(\'registrasi-wizard\', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button>' : ''}</div>
    <p class="muted small">After Care lahir dari Assign Layanan wizard Registrasi. Statusnya berubah otomatis dari tanggal akhir.</p>
    <div id="afterCareList">${skeletonSection('daftar')}</div>
  </div>`;
  loadPembimbinganList(); loadTimPengawasanList(); loadAfterCareList();
}
async function loadPembimbinganList() {
  const el = $('#bimbList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  const qs = new URLSearchParams();
  if (BIMB.dari) qs.set('dari', BIMB.dari);
  if (BIMB.sampai) qs.set('sampai', BIMB.sampai);
  if (BIMB.pk_id) qs.set('pk_id', BIMB.pk_id);
  if (BIMB.jenis) qs.set('jenis', BIMB.jenis);
  try {
    const jadwal = await api('/api/jadwal-semua?' + qs.toString());
    BIMB_ROWS = Array.isArray(jadwal) ? jadwal : [];
    let catatan = [];
    try { catatan = await api('/api/catatan-bimbingan'); } catch (e) { catatan = []; }
    const byJadwal = {}, byKlien = {};
    (Array.isArray(catatan) ? catatan : []).forEach(c => {
      if (c.jadwal_id && !byJadwal[c.jadwal_id]) byJadwal[c.jadwal_id] = c;
      if (!byKlien[c.klien_id]) byKlien[c.klien_id] = c;
    });
    if (!BIMB_ROWS.length) { el.innerHTML = emptyState('🗓', 'Tidak ada jadwal pada rentang ini', 'Ubah rentang tanggal atau filter PK / jenis, atau buat jadwal baru dari Profil Klien 360 klien.'); return; }
    el.innerHTML = BIMB_ROWS.map(j => {
      const cat = byJadwal[j.id] || byKlien[j.klien_id];
      return `<div class="list-row"><div class="grow"><b>${esc(jenisJadwalLabel(j.jenis))}</b> — ${fmtTgl(j.tanggal)} ${j.turunan ? '<span class="badge gold">Turunan</span>' : ''} • <button class="linklike" onclick="show('profil',${j.klien_id})">${esc(j.klien_nama)}</button><span class="muted"> (PK: ${esc(j.pk_nama || '-')})</span>
      <div class="meta">${esc(j.keterangan || 'Tanpa keterangan')}</div>
      ${cat ? `<div class="meta">📝 Catatan terakhir (${fmtTgl(cat.tanggal)}): ${esc(cat.catatan)}</div>` : ''}</div>
      <div class="btn-row">${j.status === 'Terjadwal'
        ? (j.turunan
          ? `<button class="primary sm" onclick="catatHasilWajlap(${j.klien_id}, '${j.tanggal}', 'Hadir', 'pembimbingan')">✓ Hadir</button><button class="ghost sm" onclick="catatHasilWajlap(${j.klien_id}, '${j.tanggal}', 'Tidak Hadir', 'pembimbingan')">Tidak Hadir</button>`
          : `<button class="primary sm" onclick="setJadwalBimb(${j.id}, 'Hadir')">✓ Hadir</button><button class="ghost sm" onclick="setJadwalBimb(${j.id}, 'Tidak Hadir')">Tidak Hadir</button>`)
        : `<span class="badge ${j.status === 'Hadir' ? '' : 'danger'}">${esc(j.status)}</span>`}
      ${j.id ? `<button class="ghost sm" onclick="openCatatanModal(${j.id}, ${j.klien_id})">Catatan</button>` : ''}</div></div>`;
    }).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat jadwal: ${esc(e.message)}</div>`; }
}
async function setJadwalBimb(id, st) {
  try { await api('/api/jadwal/' + id, { method: 'PUT', body: JSON.stringify({ status: st }) }); toast('Jadwal ditandai ' + st + '.'); loadPembimbinganList(); }
  catch (e) { toast(e.message, 'err'); }
}
function openCatatanModal(jadwalId, klienId) {
  const _jrow = BIMB_ROWS.find(x => x.id === jadwalId);
  const klienNama = _jrow ? _jrow.klien_nama : '';
  openModal('Catatan Bimbingan — ' + klienNama,
    `<form id="catForm" onsubmit="event.preventDefault(); submitCatatan(${jadwalId}, ${klienId})">
      <label>Tanggal <span class="req">*</span></label><input id="mCatTgl" type="date" value="${todayISO(0)}" required>
      <label>Catatan bimbingan <span class="req">*</span></label><textarea id="mCatIsi" rows="4" placeholder="Hasil pertemuan: kehadiran, perkembangan, kendala, rencana tindak lanjut…" required></textarea>
      <p class="hint">Catatan tampil di bawah jadwal terkait dan di timeline klien.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('catForm').requestSubmit()">Simpan Catatan</button>`);
}
async function submitCatatan(jadwalId, klienId) {
  const body = { jadwal_id: jadwalId, klien_id: klienId, tanggal: $('#mCatTgl').value, catatan: $('#mCatIsi').value.trim() };
  if (!body.tanggal || !body.catatan) { toast('Tanggal dan catatan wajib diisi.', 'err'); return; }
  try { await api('/api/catatan-bimbingan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Catatan bimbingan tersimpan.'); loadPembimbinganList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadEvaluasiList() {
  const el = $('#evalList'); if (!el) return;
  const kid = pickedKlien('evKlien');
  if (!kid) { el.innerHTML = '<p class="muted small">Pilih klien dulu (Cari → pilih dari daftar).</p>'; return; }
  el.innerHTML = skeletonSection('daftar'); // v2.05
  try {
    const d = await api('/api/evaluasi?klien_id=' + kid);
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = emptyState('📋', 'Belum ada evaluasi', 'Tambah evaluasi berkala (per periode YYYY-MM) untuk klien ini.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Periode</th><th>Tanggal</th><th>Aspek</th><th>Nilai</th><th>Catatan</th></tr></thead><tbody>
    ${rows.map(e => `<tr><td><b>${esc(e.periode)}</b></td><td>${fmtTgl(e.tanggal)}</td><td>${esc(e.aspek || '-')}</td>
      <td><span class="badge ${e.nilai === 'Baik' ? '' : e.nilai === 'Cukup' ? 'info' : 'danger'}">${esc(e.nilai || '—')}</span></td>
      <td class="small">${esc(e.catatan || '—')}</td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat evaluasi: ${esc(e.message)}</div>`; }
}
const EVAL_INDIKATOR = ['Kepatuhan syarat umum & khusus', 'Kehadiran & partisipasi bimbingan', 'Perubahan perilaku & sikap', 'Keterampilan & kemandirian', 'Respons terhadap program', 'Kondisi keluarga & lingkungan', 'Risiko pengulangan tindak pidana', 'Dukungan mitra / penjamin'];
function openEvaluasiModal() {
  openModal('Tambah Evaluasi Berkala',
    `<form id="evalForm" onsubmit="event.preventDefault(); submitEvaluasi()">
      ${klienPickerHTML('evNew', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <div class="form-grid">
        <div><label>Periode (YYYY-MM) <span class="req">*</span></label><input id="mEvPeriode" type="month" value="${monthISO()}" required></div>
        <div><label>Tanggal evaluasi</label><input id="mEvTgl" type="date" value="${todayISO(0)}"></div>
        <div><label>Aspek yang dievaluasi</label><input id="mEvAspek" placeholder="cth: Kepatuhan wajib lapor"></div>
        <div><label>Nilai umum</label><select id="mEvNilai"><option>Baik</option><option>Cukup</option><option>Kurang</option></select></div>
      </div>
      <label>Catatan</label><textarea id="mEvCatatan" rows="2"></textarea>
      <div class="section-label">Indikator evaluasi (PAS-05 Bab III.B.7) — tersimpan terstruktur</div>
      ${EVAL_INDIKATOR.map((ind, i) => `<div class="form-grid" style="grid-template-columns:1fr 150px;align-items:center"><div><label>${i + 1}. ${ind}</label></div><div><select class="evInd" data-ind="${esc(ind)}"><option value="">— tidak dinilai —</option><option>Baik</option><option>Cukup</option><option>Kurang</option></select></div></div>`).join('')}
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('evalForm').requestSubmit()">Simpan Evaluasi</button>`);
}
async function submitEvaluasi() {
  const kid = pickedKlien('evNew');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), periode: $('#mEvPeriode').value, tanggal: $('#mEvTgl').value || null, aspek: $('#mEvAspek').value.trim(), nilai: $('#mEvNilai').value, catatan: $('#mEvCatatan').value.trim() };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(body.periode || '')) { toast('Periode harus format YYYY-MM.', 'err'); return; }
  const indikator = {};
  document.querySelectorAll('.evInd').forEach(s => { if (s.value) indikator[s.dataset.ind] = s.value; });
  if (Object.keys(indikator).length) body.indikator = indikator;
  try { await api('/api/evaluasi', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Evaluasi tersimpan.'); loadEvaluasiList(); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- 5. Pelanggaran & Pencabutan ---------- */
const PEL = { page: 1, limit: 20, q: '', tingkat: '', usulanStatus: '' };
let PEL_ROWS = [], USULAN_ROWS = [];
async function renderPelanggaran(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pelanggaran &amp; Pencabutan</h2><p class="muted" style="margin:0">Usulan pencabutan diputuskan Kepala Bapas/Kasi; status tidak berubah otomatis.</p></div>
    <button class="gold" onclick="openPelanggaranModal(null, 'menu')">+ Catat Pelanggaran</button></div>
    <div class="section-label" style="margin-top:0">⚠ Pengingat pelanggar berulang (≥ 2 pelanggaran)</div>
    <div id="pelRekap">${skeletonSection('panel')}</div>
    <div class="toolbar" style="margin-top:16px">
      <div class="search"><input id="pelQ" placeholder="Cari nama klien / jenis pelanggaran…" value="${esc(PEL.q)}" oninput="PEL.q=this.value; debounced('pelanggaran', ()=>{PEL.page=1; loadPelanggaranList();})"></div>
      <select onchange="PEL.tingkat=this.value; PEL.page=1; loadPelanggaranList()"><option value="">Semua tingkat</option>${['Ringan', 'Sedang', 'Berat'].map(t => `<option ${PEL.tingkat === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    </div>
    <div id="pelList">${skeletonSection('daftar')}</div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Usulan Pencabutan</h3><button class="primary sm" onclick="openUsulanModal()">+ Usul Pencabutan</button></div>
    <div class="toolbar"><select onchange="PEL.usulanStatus=this.value; loadUsulanList()"><option value="">Semua status usulan</option>${['Diajukan', 'Disetujui', 'Ditolak'].map(s => `<option ${PEL.usulanStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div id="usulanList">${skeletonSection('daftar')}</div>
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><div><h3>Surat Pemanggilan 1 / 2 / 3</h3><p class="muted" style="margin:0">Bertahap (PAS-05); ke-3 diabaikan → kunjungan rumah &amp; usulan pencabutan.</p></div>
    <button class="primary sm" onclick="openPemanggilanModal()">+ Tambah Pemanggilan</button></div>
    ${klienPickerHTML('pmKlien', 'Pilih klien untuk melihat pemanggilan', 'terdaftar_pembimbingan')}
    <p><button class="ghost" onclick="loadPemanggilanList()">Tampilkan Pemanggilan</button></p>
    <div id="pemanggilanList"><p class="muted small">Pilih klien di atas, lalu tekan "Tampilkan Pemanggilan".</p></div>
  </div>`;
  loadPelanggaranRekap(); loadPelanggaranList(); loadUsulanList();
}
async function loadPelanggaranRekap() {
  const el = $('#pelRekap'); if (!el) return;
  el.innerHTML = skeletonSection('panel'); // v2.05
  try {
    const d = await api('/api/pelanggaran/rekap');
    const rows = Array.isArray(d) ? d : [];
    if (!rows.length) { el.innerHTML = '<p class="muted small">Tidak ada klien dengan 2 pelanggaran atau lebih. Bagus — tetap pantau.</p>'; return; }
    el.innerHTML = `<div class="grid">${rows.map(r => `<div class="stat accent-red"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${r.jumlah}">0</b><span class="stat-keep">pelanggaran • ${esc(r.klien_nama)}</span><div class="stat-sub">Terakhir ${fmtTgl(r.pelanggaran_terakhir || r.terakhir)} • <button class="linklike" onclick="show('profil',${r.klien_id})">Profil →</button></div>${(r.tidak_lapor_berturut || 0) >= 3 ? '<div style="margin-top:8px"><span class="badge danger">Tidak wajib lapor 3x berturut-turut — dapat diusulkan pencabutan</span></div>' : ''}</div>`).join('')}</div>`;
    animateCounters(el);
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat rekap: ${esc(e.message)}</div>`; }
}
async function loadPelanggaranList() {
  const el = $('#pelList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  const qs = new URLSearchParams({ page: String(PEL.page), limit: String(PEL.limit) });
  if (PEL.q) qs.set('q', PEL.q);
  if (PEL.tingkat) qs.set('tingkat', PEL.tingkat);
  try {
    const d = await api('/api/pelanggaran?' + qs.toString());
    const pg = pagedRows(d);
    PEL_ROWS = pg.rows; PEL.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('✅', 'Tidak ada pelanggaran yang cocok', 'Coba ubah kata kunci atau hapus filter tingkat.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Klien</th><th>Jenis Pelanggaran</th><th>Tingkat</th><th>Tindak Lanjut</th><th>Keterangan</th><th></th></tr></thead><tbody>
    ${pg.rows.map(p => `<tr><td>${fmtTgl(p.tanggal)}</td>
      <td><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama)}</button><br><span class="muted small">${esc(noRegTampil(p))}</span></td>
      <td><b>${esc(p.jenis)}</b></td><td>${tingkatBadge(p.tingkat)}</td>
      <td>${esc(p.tindak_lanjut || '—')}</td><td class="small">${esc(p.keterangan || '—')}</td>
      <td><button class="ghost sm" onclick="openPelanggaranEditModal(${p.id})">Ubah</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'pelanggaran')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat pelanggaran: ${esc(e.message)}</div>`; }
}
function openPelanggaranEditModal(id) {
  const p = PEL_ROWS.find(x => x.id === id);
  if (!p) { toast('Pelanggaran tidak ditemukan.', 'err'); return; }
  openModal('Ubah Pelanggaran — ' + p.jenis,
    `<form id="pelEditForm" onsubmit="event.preventDefault(); submitPelanggaranEdit(${p.id})">
      <p class="muted small">Klien: <b>${esc(p.klien_nama)}</b> • ${fmtTgl(p.tanggal)}</p>
      <label>Tingkat pelanggaran</label><select id="mPelEditTingkat">${['Ringan', 'Sedang', 'Berat'].map(t => `<option ${p.tingkat === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label>Tindak lanjut</label><input id="mPelEditTindak" value="${esc(p.tindak_lanjut || '')}" placeholder="cth: Pemanggilan & pembinaan oleh PK">
      <label>Keterangan</label><textarea id="mPelEditKet" rows="3">${esc(p.keterangan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pelEditForm').requestSubmit()">Simpan</button>`);
}
async function submitPelanggaranEdit(id) {
  const body = { tingkat: $('#mPelEditTingkat').value, tindak_lanjut: $('#mPelEditTindak').value.trim(), keterangan: $('#mPelEditKet').value.trim() };
  try { await api('/api/pelanggaran/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Pelanggaran diperbarui.'); loadPelanggaranList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadUsulanList() {
  const el = $('#usulanList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  try {
    const d = await api('/api/usulan-pencabutan' + (PEL.usulanStatus ? '?status=' + encodeURIComponent(PEL.usulanStatus) : ''));
    const rows = Array.isArray(d) ? d : [];
    USULAN_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('📝', 'Belum ada usulan pencabutan', 'Usulan diajukan bila klien berulang kali melanggar syarat program.'); return; }
    const canDecide = can(['KEPALA', 'KASI']);
    const JENJANG_LABEL = { TPP_BAPAS: 'TPP Bapas', DIPUTUSKAN: 'Diputuskan' };
    const JENJANG_URUTAN = ['TPP_BAPAS', 'DIPUTUSKAN'];
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Pelanggaran Terkait</th><th>Alasan</th><th>Tgl Usulan</th><th>Jenjang</th><th>Status</th><th>Diputuskan Oleh</th><th></th></tr></thead><tbody>
    ${rows.map(u => {
      const jenjangIdx = JENJANG_URUTAN.indexOf(u.jenjang || 'TPP_BAPAS');
      const nextJenjang = JENJANG_URUTAN[jenjangIdx + 1];
      const dok = Array.isArray(u.dokumen_checklist) ? u.dokumen_checklist : [];
      const dokLengkap = dok.length ? dok.filter(x => x.ada).length + '/' + dok.length : '—';
      return `<tr><td><button class="linklike" onclick="show('profil',${u.klien_id})">${esc(u.klien_nama)}</button><br><span class="muted small">${esc(noRegTampil(u))}</span>${u.dpo ? '<br><span class="badge danger">DPO</span>' : ''}</td>
      <td>${u.pelanggaran_jenis ? esc(u.pelanggaran_jenis) + ' (' + fmtTgl(u.pelanggaran_tanggal) + ')' : '—'}</td>
      <td class="small">${esc(u.alasan)}${u.catatan ? `<br><span class="muted">${esc(u.catatan)}</span>` : ''}<br>${u.alasan_terverifikasi ? '<span class="badge">Alasan terverifikasi ✓</span>' : '<span class="badge warn">Alasan belum terverifikasi</span>'}</td><td>${fmtTgl(u.tgl_usulan)}</td>
      <td><span class="badge info">${esc(JENJANG_LABEL[u.jenjang || 'TPP_BAPAS'] || u.jenjang)}</span><br><span class="muted small">Dokumen: ${dokLengkap}</span></td>
      <td>${usulanBadge(u.status)}</td><td>${esc(u.diputuskan_oleh || '—')}${u.catatan_keputusan ? `<br><span class="muted small">${esc(u.catatan_keputusan)}</span>` : ''}</td>
      <td><div class="btn-row">
        ${!u.alasan_terverifikasi ? `<button class="primary sm" onclick="openVerifikasiModal(${u.id})">Verifikasi Alasan</button>` : ''}
        <button class="ghost sm" onclick="openDokumenChecklistModal(${u.id})">Checklist Dokumen</button>
        ${canDecide && nextJenjang && u.status !== 'Ditolak' ? `<button class="ghost sm" onclick="naikJenjang(${u.id}, '${nextJenjang}')">→ ${esc(JENJANG_LABEL[nextJenjang])}</button>` : ''}
        ${canDecide && u.status === 'Diajukan' ? `<button class="primary sm" onclick="decideUsulan(${u.id}, 'Disetujui')">Setujui</button><button class="danger sm" onclick="decideUsulan(${u.id}, 'Ditolak')">Tolak</button>` : ''}
        ${canDecide && !u.penghentian_tetap_diawasi ? `<button class="ghost sm" onclick="tetapkanPenghentian(${u.id})">Akhiri Pengawasan (tetap diawasi)</button>` : ''}
        ${canDecide && !u.dpo ? `<button class="danger sm" onclick="tetapkanDPO(${u.id})">Tetapkan DPO</button>` : ''}
        <button class="ghost sm" onclick="cetakUsulanPencabutan(${u.id})">🖨 Cetak Usulan</button>
        <button class="ghost sm" onclick="openUsulanStatusModal(${u.id})">Ubah Status</button>
      </div></td></tr>`; }).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat usulan: ${esc(e.message)}</div>`; }
}
function decideUsulan(id, status) {
  const label = status === 'Disetujui' ? 'Setujui' : 'Tolak';
  confirmModal(label + ' Usulan Pencabutan', label + ' usulan pencabutan ini? Keputusan dicatat atas nama Anda. Status klien TIDAK berubah otomatis — pencabutan diputuskan pejabat berwenang.', label, async () => {
    try { await api('/api/usulan-pencabutan/' + id, { method: 'PUT', body: JSON.stringify({ status }) }); toast('Usulan pencabutan ' + (status === 'Disetujui' ? 'disetujui.' : 'ditolak.')); loadUsulanList(); }
    catch (e) { toast(e.message, 'err'); }
  });
}
function openUsulanModal() {
  openModal('Usul Pencabutan Program',
    `<form id="usulanForm" onsubmit="event.preventDefault(); submitUsulan()">
      ${klienPickerHTML('usKlien', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <p><button type="button" class="ghost sm" onclick="loadPelanggaranForKlien('usKlien')">Muat pelanggaran klien ini ↓</button></p>
      <label>Pelanggaran terkait (opsional)</label><select id="usPel"><option value="">— Tanpa pelanggaran spesifik —</option></select>
      <label>Alasan usulan — Permenkumham 7/2022 Pasal 139 <span class="req">*</span></label><select id="mUsAlasan">${(ALASAN_PENCABUTAN.length ? ALASAN_PENCABUTAN : DEFAULT_ALASAN_PENCABUTAN).map(a => `<option>${esc(a)}</option>`).join('')}</select>
      <label>Catatan tambahan</label><textarea id="mUsCatatan" rows="2" placeholder="Uraian tambahan / bukti pendukung…"></textarea>
      <label>Tanggal usulan <span class="req">*</span></label><input id="mUsTgl" type="date" value="${todayISO(0)}" required>
      <p class="hint">Usulan berstatus "Diajukan" sampai diputuskan Kepala Bapas / Kasi. Keputusan tidak mengubah status klien secara otomatis.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('usulanForm').requestSubmit()">Ajukan Usulan</button>`);
}
async function loadPelanggaranForKlien(prefix) {
  const kid = pickedKlien(prefix), sel = $('#usPel');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  try {
    const k = await api('/api/klien/' + kid);
    const rows = k.pelanggaran || [];
    sel.innerHTML = '<option value="">— Tanpa pelanggaran spesifik —</option>' + rows.map(p => `<option value="${p.id}">${esc(p.jenis)} — ${fmtTgl(p.tanggal)}</option>`).join('');
    if (!rows.length) toast('Klien ini belum punya catatan pelanggaran.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitUsulan() {
  const kid = pickedKlien('usKlien');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), pelanggaran_id: $('#usPel').value ? Number($('#usPel').value) : null, alasan: $('#mUsAlasan').value.trim(), catatan: $('#mUsCatatan').value.trim(), tgl_usulan: $('#mUsTgl').value };
  if (!body.alasan || !body.tgl_usulan) { toast('Alasan dan tanggal usulan wajib diisi.', 'err'); return; }
  try { await api('/api/usulan-pencabutan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Usulan pencabutan diajukan.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}
function openUsulanStatusModal(id) {
  const u = USULAN_ROWS.find(x => x.id === id);
  if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
  const canDecide = can(['KEPALA', 'KASI']);
  const opts = canDecide ? ['Diajukan', 'Disetujui', 'Ditolak'] : ['Diajukan'];
  openModal('Ubah Status Usulan — ' + u.klien_nama,
    `<form id="usStatusForm" onsubmit="event.preventDefault(); submitUsulanStatus(${u.id})">
      <p class="muted small">Alasan: ${esc(u.alasan)}</p>
      <label>Status usulan</label><select id="mUsStatus">${opts.map(s => `<option ${u.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      ${canDecide ? '' : '<p class="hint">Hanya Kepala Bapas / Kasi yang dapat menyetujui atau menolak usulan.</p>'}
      <label>Catatan keputusan</label><textarea id="mUsCatatan" rows="2">${esc(u.catatan_keputusan || '')}</textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('usStatusForm').requestSubmit()">Simpan</button>`);
}
async function submitUsulanStatus(id) {
  const body = { status: $('#mUsStatus').value, catatan_keputusan: $('#mUsCatatan').value.trim() };
  try { await api('/api/usulan-pencabutan/' + id, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Status usulan diperbarui.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- 6. Laporan & Statistik ---------- */
/* ---------- v1.3 SE 208/PAS-147: Buku Registrasi = 3 buku ---------- */
const BUKU = { page: 1, limit: 50, buku: '', jenis_layanan: '', dari: '', sampai: '' };
const BUKU_LIST = [
  { kode: 'DEWASA', label: 'Buku Registrasi Klien Dewasa' },
  { kode: 'ANAK', label: 'Buku Registrasi Klien Anak' },
  { kode: 'ANAK_LT12', label: 'Buku Registrasi Klien Anak < 12 Tahun' },
];
const bukuLabel = b => (BUKU_LIST.find(x => x.kode === b) || {}).label || b || '-';
const BUKU_JENIS_LAYANAN = ['Litmas', 'Diversi', 'Pendampingan', 'Pembimbingan', 'Pengawasan', 'Pidana Tambahan'];
let BUKU_TAHUN = new Date().getFullYear();
function bukuFilterChange(key, val) { BUKU[key] = val; BUKU.page = 1; loadBukuRegister(); }
async function loadBukuRegister() {
  const el = $('#bukuBody'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(BUKU.page), limit: String(BUKU.limit) });
  if (BUKU.buku) qs.set('buku', BUKU.buku);
  if (BUKU.jenis_layanan) qs.set('jenis_layanan', BUKU.jenis_layanan);
  if (BUKU.dari) qs.set('dari', BUKU.dari);
  if (BUKU.sampai) qs.set('sampai', BUKU.sampai);
  try {
    const d = await api('/api/buku-register?' + qs.toString());
    const pg = pagedRows(d);
    BUKU.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('📖', 'Tidak ada entri Buku Registrasi yang cocok', 'Ubah filter buku, jenis layanan, atau periode.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Buku</th><th>No. Urut</th><th>No Registrasi</th><th>Nama</th><th>Program</th><th>Keaktifan</th><th>PK</th><th>Tgl Mulai</th><th></th></tr></thead><tbody>
    ${pg.rows.map(r => `<tr><td>${esc(bukuLabel(r.buku || r.kode_buku))}</td><td>${esc(r.no_urut_buku ?? '-')}</td><td>${esc(noRegTampil(r) || '-')}</td>
      <td><button class="linklike" onclick="show('profil',${r.id})">${esc(r.nama)}</button></td>
      <td>${programLabel(r.jenis_program)}</td><td>${keaktifanBadge(r)}</td><td>${esc(r.pk_nama || '-')}</td><td>${fmtTgl(r.tgl_mulai)}</td>
      <td></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'buku')}`;
    const pr = $('#bukuPrint');
    if (pr) pr.innerHTML = `<h2>Buku Registrasi — ${esc(INST.nama)}</h2><p class="muted">Buku: ${esc(BUKU.buku ? bukuLabel(BUKU.buku) : 'Semua (3 buku)')} • Layanan: ${esc(BUKU.jenis_layanan || 'Semua')} • Periode: ${esc(BUKU.dari || '—')} s.d. ${esc(BUKU.sampai || '—')} • Dicetak ${new Date().toLocaleDateString('id-ID')}</p>
    <table class="print-table"><thead><tr><th>Buku</th><th>No. Urut</th><th>No Registrasi</th><th>Nama</th><th>Program</th><th>Keaktifan</th><th>PK</th><th>Tgl Mulai</th></tr></thead><tbody>
    ${pg.rows.map(r => `<tr><td>${esc(bukuLabel(r.buku || r.kode_buku))}</td><td>${esc(r.no_urut_buku ?? '-')}</td><td>${esc(noRegTampil(r) || '-')}</td><td>${esc(r.nama)}</td><td>${esc(programLabel(r.jenis_program))}</td><td>${r.keaktifan === 'aktif' ? 'Aktif Bimbingan' : r.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan' : r.keaktifan === 'litmas_saja' ? 'Litmas Saja' : 'Berakhir — Arsip'}</td><td>${esc(r.pk_nama || '-')}</td><td>${fmtTgl(r.tgl_mulai)}</td></tr>`).join('')}
    </tbody></table>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat Buku Registrasi: ${esc(e.message)}</div>`; }
}
async function loadPenutupanRekap() {
  const el = $('#penutupanBody'); if (!el) return;
  el.innerHTML = skeletonSection('panel'); // v2.05
  try {
    const d = await api('/api/buku-register/penutupan?tahun=' + BUKU_TAHUN);
    const rekap = d.rekap || [];
    const penutupan = d.penutupan || [];
    el.innerHTML = `
    ${rekap.length ? `<div class="table-wrap"><table><thead><tr><th>Buku</th><th>Jumlah Klien</th></tr></thead><tbody>
      ${rekap.map(r => `<tr><td><b>${esc(bukuLabel(r.buku || r.kode_buku))}</b></td><td><b>${r.jumlah}</b></td></tr>`).join('')}
      <tr><td><b>Total</b></td><td><b>${rekap.reduce((a, r) => a + (r.jumlah || 0), 0)}</b></td></tr>
    </tbody></table></div>` : '<p class="muted">Belum ada rekap untuk tahun ini.</p>'}
    ${penutupan.length ? `<div class="section-label">Penutupan yang sudah dicatat</div>${penutupan.map(p => `<div class="list-row"><div class="grow"><b>Tutup ${fmtTgl(p.tanggal_tutup)}</b><div class="meta">${esc(p.catatan_ba || 'Tanpa catatan BA')}</div></div></div>`).join('')}` : '<p class="hint">Belum ada penutupan tahun ini. Penutupan tiap akhir tahun / pergantian Kepala Bapas.</p>'}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat penutupan register: ${esc(e.message)}</div>`; }
}
async function submitPenutupan() {
  const body = { tahun: BUKU_TAHUN, tanggal_tutup: $('#penTglTutup').value || null, catatan_ba: $('#penCatatanBa').value.trim() };
  if (!body.tanggal_tutup) { toast('Tanggal tutup wajib diisi.', 'err'); return; }
  try {
    await api('/api/buku-register/penutupan', { method: 'POST', body: JSON.stringify(body) });
    toast('Penutupan register tahun ' + BUKU_TAHUN + ' tersimpan.');
    loadPenutupanRekap();
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- v1.3 SE 208: Dasar Hukum ---------- */
const DEFAULT_DASAR_HUKUM = [
  { nomor: 'UU 11/2012', nama: 'Sistem Peradilan Pidana Anak', keterangan: 'Diversi & peradilan anak.' },
  { nomor: 'UU 22/2022', nama: 'Pemasyarakatan', keterangan: 'Dasar pembimbingan klien Bapas (Pasal 15).' },
  { nomor: 'KUHP UU 1/2023', nama: 'Kitab Undang-Undang Hukum Pidana', keterangan: 'Pidana Pengawasan & Pidana Kerja Sosial.' },
  { nomor: 'UU 1/2026', nama: 'Penyesuaian Pidana', keterangan: 'Penyesuaian pidana KUHP.' },
  { nomor: 'KUHAP UU 20/2025', nama: 'Kitab Undang-Undang Hukum Acara Pidana', keterangan: 'Jalur KUHAP & Pasal 54.' },
  { nomor: 'PP 31/1999', nama: 'Pembinaan dan Pembimbingan Warga Binaan Pemasyarakatan', keterangan: 'Pembinaan & pembimbingan.' },
  { nomor: 'Permenkumham 03/2018 jo. 16/2023', nama: 'Syarat dan Tata Cara Pemberian Remisi, Asimilasi, Cuti, PB, CB, CMB', keterangan: 'Syarat program integrasi.' },
  { nomor: 'Permen Imipas 1/2024', nama: 'Organisasi dan Tata Kerja Kementerian Imigrasi dan Pemasyarakatan', keterangan: 'Organisasi Imipas.' },
  { nomor: 'Kepdirjen PAS-147.OT.02.02/2025', nama: 'Standar Registrasi Klien Pemasyarakatan', keterangan: 'Standar registrasi 2025 — registrasi berbasis klien, 3 Buku Registrasi.' },
  { nomor: 'Kepdirjen PAS-05.OT.02.02/2026', nama: 'Pedoman Pengawasan Program Pembimbingan Klien', keterangan: 'Pengawasan program pembimbingan.' },
  { nomor: 'SE PAS-208.UM.01.01/2026', nama: 'Mekanisme Registrasi Klien Pemasyarakatan dan Penelitian Kemasyarakatan', keterangan: 'Mekanisme registrasi & Litmas (24 Jun 2026).' },
  { nomor: 'SE PAS-1736.PK.07.01/2026', nama: 'Penguatan Tata Kelola Litmas', keterangan: 'Tenggat Litmas 7 hari kerja (dewasa) / 3 hari kerja (anak).' },
];
async function loadDasarHukum() {
  const el = $('#dasarHukumBody'); if (!el) return;
  let rows = DEFAULT_DASAR_HUKUM;
  try { const d = await api('/api/dasar-hukum'); if (Array.isArray(d) && d.length) rows = d; } catch (e) {}
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nomor</th><th>Nama</th><th>Keterangan</th></tr></thead><tbody>
  ${rows.map(r => `<tr><td><b>${esc(r.nomor)}</b></td><td>${esc(r.nama)}</td><td class="small">${esc(r.keterangan || '')}</td></tr>`).join('')}
  </tbody></table></div>`;
}
let LAP_BULAN = monthISO();
async function renderLaporan(v) {
  // v1.33 — PK hanya melihat laporan caseload-nya: kartu Dasar Hukum,
  // Buku Registrasi, dan Penutupan tidak dirender dan tidak dimuat.
  // Pejabat/Registrasi/Admin TU tetap lengkap seperti sebelumnya.
  const isPK = !!(ME && ME.peran === 'PK');
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Laporan &amp; Statistik</h2><p class="muted" style="margin:0">${isPK ? 'Rekap beban kasus Anda — hanya klien yang menjadi tanggung jawab Anda.' : 'Rekap administratif; keputusan hukum tetap pejabat berwenang.'}</p></div>
    <button class="ghost" onclick="cetakDariElemen('lapPrint', 'Laporan Bulanan')">🖨 Cetak Laporan Bulanan (Semua Klien)</button></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Bulan laporan</label><input type="month" id="lapBulan" value="${LAP_BULAN}"></div>
      <button class="primary" style="align-self:flex-end" onclick="LAP_BULAN=$('#lapBulan').value||LAP_BULAN; loadLaporan()">Muat Laporan</button>
    </div>
    <div id="lapBody">${skeletonSection('tabel')}</div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><div><h2>Laporan Pengawasan</h2><p class="muted" style="margin:0">Rekap pengawasan per program/jenis/status — form tersendiri di menu Pengawasan.</p></div>
    <button class="ghost" onclick="cetakLaporanPengawasanRekap()">🖨 Cetak Rekap Pengawasan</button></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="lapPngDari"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="lapPngSampai"></div>
      <button class="primary" style="align-self:flex-end" onclick="loadLaporanPengawasan()">Tampilkan</button>
    </div>
    <div id="lapPengawasanBody">${skeletonSection('tabel')}</div>
  </div>
  <div class="print-only" id="lapPrint"></div>` + (isPK ? '' : `
  <div class="card anim-in-2">
    <div class="card-head"><div><h2>Dasar Hukum</h2><p class="muted" style="margin:0">Acuan hukum — Standar Registrasi Klien PAS-147/2025 &amp; SE 208/2026.</p></div></div>
    <div id="dasarHukumBody">${skeletonSection('tabel')}</div>
    <p class="hint" style="margin-top:12px">Laporan pelaksanaan registrasi Klien + Litmas disampaikan Kepala Bapas setiap bulan ke Kanwil (tembusan Kabid Bimkemas).</p>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><div><h2>Buku Registrasi</h2><p class="muted" style="margin:0">3 buku (Kepdirjen PAS-147.OT.02.02/2025) sebagai filter data klien.</p></div>
    <button class="ghost" onclick="cetakDariElemen('bukuPrint', 'Buku Registrasi')">🖨 Cetak Buku Registrasi</button></div>
    <div class="toolbar">
      <select onchange="bukuFilterChange('buku', this.value)"><option value="">Semua buku (3 buku)</option>${BUKU_LIST.map(b => `<option value="${b.kode}" ${BUKU.buku === b.kode ? 'selected' : ''}>${b.label}</option>`).join('')}</select>
      <select onchange="bukuFilterChange('jenis_layanan', this.value)"><option value="">Semua layanan</option>${BUKU_JENIS_LAYANAN.map(s => `<option ${BUKU.jenis_layanan === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="bukuDari" value="${BUKU.dari}" onchange="bukuFilterChange('dari', this.value)"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="bukuSampai" value="${BUKU.sampai}" onchange="bukuFilterChange('sampai', this.value)"></div>
      <button class="primary" style="align-self:flex-end" onclick="BUKU.page=1; loadBukuRegister()">Tampilkan</button>
    </div>
    <div id="bukuBody">${skeletonSection('tabel')}</div>
  </div>
  <div class="print-only" id="bukuPrint"></div>
  <div class="card anim-in-3">
    <div class="card-head"><div><h2>Penutupan Buku Registrasi Tahunan</h2><p class="muted" style="margin:0">Penutupan buku registrasi tiap akhir tahun dan saat pergantian Kepala Bapas (berita acara).</p></div></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Tahun</label><input type="number" id="penTahun" value="${BUKU_TAHUN}" min="2020" max="2100" style="width:120px" onchange="BUKU_TAHUN=Number(this.value)||BUKU_TAHUN; loadPenutupanRekap()"></div>
      <button class="primary" style="align-self:flex-end" onclick="loadPenutupanRekap()">Tampilkan Rekap</button>
    </div>
    <div id="penutupanBody">${skeletonSection('panel')}</div>
    ${can(['KEPALA', 'ADMIN_TU']) ? `<div class="divider"></div><h3>Tutup tahun register</h3>
    <div class="form-grid">
      <div><label>Tanggal tutup <span class="req">*</span></label><input id="penTglTutup" type="date" value="${todayISO(0)}"></div>
      <div><label>Catatan BA pergantian Kepala Bapas</label><input id="penCatatanBa" placeholder="cth: BA pergantian Kepala Bapas No. …"></div>
    </div>
    <p><button class="primary" onclick="submitPenutupan()">Simpan Penutupan Tahun ${BUKU_TAHUN}</button></p>` : '<p class="muted small">Hanya Kepala Bapas &amp; Admin TU yang dapat mencatat penutupan register tahunan.</p>'}
  </div>`);
  loadLaporan(); loadLaporanPengawasan();
  if (!isPK) { loadBukuRegister(); loadPenutupanRekap(); loadDasarHukum(); }
}
let LAP_PENGAWASAN = null;
async function loadLaporanPengawasan() {
  const el = $('#lapPengawasanBody'); if (!el) return;
  const qs = new URLSearchParams();
  const dari = $('#lapPngDari') && $('#lapPngDari').value;
  const sampai = $('#lapPngSampai') && $('#lapPngSampai').value;
  if (dari) qs.set('dari', dari);
  if (sampai) qs.set('sampai', sampai);
  try {
    const d = await api('/api/pengawasan/laporan' + (qs.toString() ? '?' + qs.toString() : ''));
    LAP_PENGAWASAN = d;
    const ringkas = (obj, labelFn) => Object.entries(obj || {})
      .map(([k, n]) => `${esc(labelFn ? labelFn(k) : k)}: <b>${n}</b>`).join(' • ') || '—';
    el.innerHTML = `
    <div class="grid" style="margin-top:6px">
      <div class="stat"><div class="stat-icon">${ico('shield', 20)}</div><b>${d.total}</b><span>Total pengawasan</span></div>
      <div class="stat accent-green"><div class="stat-icon">${ico('check', 20)}</div><b>${d.aktif}</b><span>Aktif</span></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('doc', 20)}</div><b>${d.selesai}</b><span>Selesai</span></div>
    </div>
    <p class="hint" style="margin-top:10px">Per program: ${ringkas(d.per_program, k => programLabel(k))}<br>
    Per jenis: ${ringkas(d.per_jenis)} • Per status: ${ringkas(d.per_status)}</p>
    ${d.rows.length ? `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Program</th><th>Jenis</th><th>PK Pengawas</th><th>Periode</th><th>Status</th><th>Hasil</th></tr></thead>
      <tbody>${d.rows.map(p => `<tr><td>${esc(p.klien_nama)}</td><td>${esc(p.program ? programLabel(p.program) : '-')}</td><td>${esc(p.jenis_pengawasan)}</td><td>${esc(p.pk_nama || '-')}</td><td>${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_akhir || p.tgl_selesai)}</td><td>${esc(p.status)}</td><td>${esc(p.catatan_hasil || '-')}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted small">Belum ada pengawasan pada periode ini.</p>'}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat laporan pengawasan: ${esc(e.message)}</div>`; }
}
function cetakLaporanPengawasanRekap() {
  const d = LAP_PENGAWASAN;
  if (!d) { toast('Muat laporan pengawasan dulu.', 'err'); return; }
  cetakV16('LAPORAN PENGAWASAN', INST.nama,
    `<p>Total pengawasan: <b>${d.total}</b> • Aktif: <b>${d.aktif}</b> • Selesai: <b>${d.selesai}</b></p>
     <table class="print-table"><thead><tr><th>Klien</th><th>Program</th><th>Jenis</th><th>PK Pengawas</th><th>Periode</th><th>Status</th><th>Hasil</th></tr></thead>
     <tbody>${d.rows.map(p => `<tr><td>${esc(p.klien_nama)}</td><td>${esc(p.program ? programLabel(p.program) : '-')}</td><td>${esc(p.jenis_pengawasan)}</td><td>${esc(p.pk_nama || '-')}</td><td>${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_akhir || p.tgl_selesai)}</td><td>${esc(p.status)}</td><td>${esc(p.catatan_hasil || '-')}</td></tr>`).join('')}</tbody></table>`);
}
async function loadLaporan() {
  const el = $('#lapBody'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  try {
    const d = await api('/api/laporan?bulan=' + LAP_BULAN);
    // v1.33 — PK: hanya caseload; rekap per PK/seksi + tabel kecamatan
    // tidak ditampilkan (dan memang tidak dikirim server).
    const isPK = !!((ME && ME.peran === 'PK') || d.cakupan === 'caseload');
    const progParts = (d.perProgram || []).map(p => ({ label: programLabel(p.program), aktif: p.aktif || 0, berakhir: p.berakhir || 0 }))
      .sort((a, b) => (b.aktif + b.berakhir) - (a.aktif + a.berakhir));
    const kecParts = (d.perKecamatan || []).map(k => ({ label: k.nama, aktif: k.aktif || 0, berakhir: k.berakhir || 0 }));
    const pkParts = (d.perPK || []).filter(p => p.jumlah > 0).map(p => ({ label: p.nama, value: p.jumlah }));
    const subStacked = '<p class="hint" style="margin:0 0 10px">Emas = Aktif Bimbingan, navy = Berakhir — Arsip (historis, tetap terhitung di Laporan).</p>';
    el.innerHTML = `
    <div class="grid" style="margin-top:6px">
      <div class="stat"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${d.totalKlien}">0</b><span>Total klien</span><div class="stat-sub">${d.klienBaruBulanIni} baru bulan ini</div></div>
      <div class="stat accent-green"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmas.selesai}">0</b><span>Litmas selesai (semua waktu)</span><div class="stat-sub">${d.litmas.masuk} masuk • ${d.litmas.diproses} diproses</div></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('gavel', 20)}</div><b data-count="${d.sidangBulanIni}">0</b><span>Sidang TPP bulan ini</span><div class="stat-sub">berpeserta dalam scope Anda</div></div>
      <div class="stat accent-amber"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${d.pelanggaranBulanIni}">0</b><span>Pelanggaran bulan ini</span><div class="stat-sub">${d.selesaiBulanIni} klien selesai bulan ini</div></div>
    </div>
    ${d.klienAktif != null ? `<div class="card" style="margin-top:16px"><h3>Keaktifan Klien</h3>
      <div class="table-wrap"><table><tbody>
        <tr><td>Aktif Bimbingan</td><td><b>${d.klienAktif}</b></td></tr>
        <tr><td>Berakhir — Arsip</td><td><b>${d.klienBerakhir}</b></td></tr>
        <tr><td style="padding-left:24px" class="muted">di antaranya: Pembimbingan berakhir</td><td><b>${d.klienPembimbinganBerakhir}</b></td></tr>
        <tr><td style="padding-left:24px" class="muted">di antaranya: Bebas Murni</td><td><b>${d.klienBebasMurni}</b></td></tr>
        <tr><td>Belum Aktif Bimbingan</td><td><b>${d.klienBelumAktif}</b></td></tr>
        <tr><td>Litmas Saja (non-reintegrasi)</td><td><b>${d.klienLitmasSaja ?? '—'}</b></td></tr>
      </tbody></table></div>
      ${d.litmasRincian ? `<p class="hint" style="margin-top:10px">Litmas klien terdaftar pembimbingan: <b>${d.litmasRincian.terdaftar.baris}</b> baris / ${d.litmasRincian.terdaftar.klien} klien (${d.litmasRincian.terdaftar.masuk} Masuk • ${d.litmasRincian.terdaftar.selesai} Selesai) • Litmas-only: <b>${d.litmasRincian.litmas_only.baris}</b> baris / ${d.litmasRincian.litmas_only.klien} klien (${d.litmasRincian.litmas_only.masuk} Masuk • ${d.litmasRincian.litmas_only.selesai} Selesai)</p>` : ''}
      <p class="hint">Aktif Bimbingan = ada SK/penetapan + berjalan. Berakhir — Arsip = pernah dibimbing lalu berakhir / bebas murni, terarsip otomatis dan keluar dari hitungan aktif Beranda; di Laporan tetap terhitung historis. Belum Aktif Bimbingan = Litmas reintegrasi, belum pernah pembimbingan. Litmas Saja = Litmas non-reintegrasi, tidak masuk layanan bimbingan.</p></div>` : ''}
    <div class="grid-2" style="margin-top:16px">
      <div class="card" style="margin-bottom:0"><h3>Klien per Program</h3>${subStacked}${progParts.length ? stackedBarsHTML(progParts) : '<p class="muted">Belum ada data program.</p>'}</div>
      <div class="card" style="margin-bottom:0"><h3>Klien per Kecamatan</h3>${subStacked}${kecParts.length ? stackedBarsHTML(kecParts) : '<p class="muted">Belum ada data kecamatan.</p>'}</div>
    </div>
    ${isPK ? '' : `<div class="card" style="margin:16px 0 0"><h3>Klien per PK</h3>${pkParts.length ? barsHTML(pkParts, Math.max(...pkParts.map(p => p.value), 1)) : '<p class="muted">Belum ada klien yang ditugaskan ke PK.</p>'}</div>`}
    ${isPK ? `<div style="margin-top:16px"><div class="section-label" style="margin-top:0">Rekap per Program (beban kasus Anda)</div>
        <div class="table-wrap"><table><thead><tr><th>Program</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Jumlah</th></tr></thead><tbody>${(d.perProgram || []).map(p => `<tr><td>${esc(programLabel(p.program))}</td><td>${p.aktif || 0}</td><td>${p.berakhir || 0}</td><td><b>${p.jumlah}</b></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Belum ada data.</td></tr>'}</tbody></table></div>
        <p class="hint" style="margin-top:8px">Jumlah = semua klien per program termasuk arsip; grafik: Aktif Bimbingan vs Berakhir — Arsip.</p></div>`
    : `<div class="grid-2" style="margin-top:16px">
      <div><div class="section-label" style="margin-top:0">Rekap per Seksi</div>
        <div class="table-wrap"><table><tbody><tr><td>Bimbingan Klien Dewasa (BKD)</td><td><b>${(d.perSeksi || {}).BKD ?? '—'}</b></td></tr><tr><td>Bimbingan Klien Anak (BKA)</td><td><b>${(d.perSeksi || {}).BKA ?? '—'}</b></td></tr></tbody></table></div></div>
      <div><div class="section-label" style="margin-top:0">Rekap per Program</div>
        <div class="table-wrap"><table><thead><tr><th>Program</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Jumlah</th></tr></thead><tbody>${(d.perProgram || []).map(p => `<tr><td>${esc(programLabel(p.program))}</td><td>${p.aktif || 0}</td><td>${p.berakhir || 0}</td><td><b>${p.jumlah}</b></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Belum ada data.</td></tr>'}</tbody></table></div></div>
    </div>
    <div class="grid-2" style="margin-top:16px">
      <div><div class="section-label" style="margin-top:0">Rekap per Kecamatan</div>
        <div class="table-wrap"><table><thead><tr><th>Kecamatan</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Jumlah</th></tr></thead><tbody>${(d.perKecamatan || []).map(k => `<tr><td>${esc(k.nama)}</td><td>${k.aktif || 0}</td><td>${k.berakhir || 0}</td><td><b>${k.jumlah}</b></td></tr>`).join('')}</tbody></table></div></div>
      <div><div class="section-label" style="margin-top:0">Rekap per PK</div>
        <div class="table-wrap"><table><tbody>${(d.perPK || []).map(p => `<tr><td>${esc(p.nama)}</td><td><b>${p.jumlah}</b></td></tr>`).join('') || '<tr><td colspan="2" class="muted">Belum ada data.</td></tr>'}</tbody></table></div></div>
    </div>`}
    <p class="hint" style="margin-top:14px">Definisi: angka bulan ${esc(d.bulan)} memakai tanggal aslinya — klien baru dari tanggal register, Litmas masuk dari tanggal diterima, Litmas selesai dari tanggal kirim Srikandi, klien selesai dari tanggal pengakhiran/akhir bimbingan; bukan tanggal data dimasukkan. Yang tanggal aslinya kosong tidak dihitung pada bulan mana pun${(d.klienBaruTanpaTanggalRegister || d.litmasMasukTanpaTanggal || d.litmasSelesaiTanpaTanggal) ? ` (tanpa tanggal terbaca: klien ${d.klienBaruTanpaTanggalRegister || 0} • Litmas masuk ${d.litmasMasukTanpaTanggal || 0} • Litmas selesai ${d.litmasSelesaiTanpaTanggal || 0})` : ''}. Litmas dihitung sepanjang waktu per status; sidang bulan ini = sidang berpeserta dalam scope Anda.</p>
    ${isPK
      ? `<div class="notice" style="margin-top:14px"><b>Aktivitas beban kasus Anda — bulan ${esc(d.bulan)}:</b> Klien baru bulan ini <b>${d.klienBaruBulanIni ?? '—'}</b> • Litmas masuk bulan ini <b>${d.litmas_masuk_bulan ?? '—'}</b> • Litmas selesai bulan ini <b>${d.litmas_selesai_bulan ?? '—'}</b>.</div>`
      : (d.registrasiBulanIni !== undefined || d.litmas_masuk_bulan !== undefined || d.litmas_selesai_bulan !== undefined) ? `<div class="notice" style="margin-top:14px"><b>Pelaporan bulanan ke Kanwil (tembusan Kabid Bimkemas) — bulan ${esc(d.bulan)}:</b> Registrasi bulan ini <b>${d.registrasiBulanIni ?? d.klienBaruBulanIni ?? '—'}</b> • Litmas masuk bulan ini <b>${d.litmas_masuk_bulan ?? '—'}</b> • Litmas selesai bulan ini <b>${d.litmas_selesai_bulan ?? '—'}</b>.</div>` : `<p class="hint" style="margin-top:14px">Laporan pelaksanaan registrasi Klien + Litmas disampaikan Kepala Bapas setiap bulan ke Kanwil (tembusan Kabid Bimkemas).</p>`}
    <div class="divider"></div>
    <h3>Rekap Pengawasan, Izin &amp; Penindakan (v1.6 — PAS-05/2026)</h3>
    <div class="grid" style="margin-top:6px">
      <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b>${d.izinAktif ?? 0}</b><span>Izin aktif (luar kota/negeri)</span><div class="stat-sub">${(d.izinPerJenis || []).map(x => (x.jenis === 'LUAR_KOTA' ? 'Luar kota' : 'Luar negeri') + ': ' + x.jumlah).join(' • ') || 'Belum ada izin'}</div></div>
      <div class="stat accent-green"><div class="stat-icon">${ico('shield', 20)}</div><b>${d.pengawasanAktif ?? 0}</b><span>Pengawasan aktif</span><div class="stat-sub">${(d.pengawasanPerJenis || []).map(x => esc(x.jenis) + ': ' + x.jumlah).join(' • ') || 'Belum ada pengawasan'}</div></div>
      <div class="stat accent-amber"><div class="stat-icon">${ico('alert', 20)}</div><b>${d.dpoJumlah ?? 0}</b><span>Klien berstatus DPO</span><div class="stat-sub">${d.afterCareAktif ?? 0} After Care aktif • ${d.kelompokJumlah ?? 0} Kelompok Layanan</div></div>
      <div class="stat accent-red"><div class="stat-icon">${ico('gavel', 20)}</div><b>${(d.usulanPerJenjang || []).reduce((a, x) => a + x.jumlah, 0)}</b><span>Usulan pencabutan (semua jenjang)</span><div class="stat-sub">${(d.usulanPerJenjang || []).map(x => esc(x.jenjang) + ': ' + x.jumlah).join(' • ') || 'Belum ada usulan'}</div></div>
    </div>
    ${(!isPK && (d.perPK || []).some(p => p.beban_lebih)) ? `<div class="notice" style="margin-top:14px"><b>⚠ Peringatan rasio beban kasus PK 1:10 (Standar Bimbingan 2016):</b> ${(d.perPK || []).filter(p => p.beban_lebih).map(p => esc(p.nama) + ' (' + p.jumlah + ' klien Aktif Bimbingan)').join(', ')} — peringatan, bukan pembatas keras; PK tetap bisa ditugaskan dengan alasan.</div>` : ''}`;
    animateCounters(el);
    const pr = $('#lapPrint');
    if (pr) pr.innerHTML = `<p class="muted" style="margin:0">${esc(INST.nama_panjang)}</p><h2>${isPK ? 'Laporan Beban Kasus PK' : 'Laporan Bulanan'} — ${esc(d.bulan)}</h2><p class="muted">${isPK ? 'Beban Kasus: ' + esc((ME && ME.nama) || '') + ' • ' : ''}Dicetak ${new Date().toLocaleDateString('id-ID')}</p>
    <table class="print-table"><tbody>
      <tr><td>Total klien termasuk arsip</td><td><b>${d.totalKlien}</b></td></tr>
      <tr><td>Keaktifan — Aktif Bimbingan / Berakhir — Arsip / Belum Aktif Bimbingan / Litmas Saja</td><td><b>${d.klienAktif ?? '—'} / ${d.klienBerakhir ?? '—'} / ${d.klienBelumAktif ?? '—'} / ${d.klienLitmasSaja ?? '—'}</b></td></tr>
      <tr><td>&nbsp;&nbsp;di antaranya Berakhir — Arsip: Pembimbingan berakhir / Bebas Murni</td><td><b>${d.klienPembimbinganBerakhir ?? '—'} / ${d.klienBebasMurni ?? '—'}</b></td></tr>
      <tr><td>Klien baru bulan ini</td><td><b>${d.klienBaruBulanIni}</b></td></tr>
      ${isPK ? '' : `<tr><td>Seksi BKD / BKA</td><td><b>${(d.perSeksi || {}).BKD ?? '—'} / ${(d.perSeksi || {}).BKA ?? '—'}</b></td></tr>`}
      <tr><td>Litmas masuk / diproses / selesai</td><td><b>${d.litmas.masuk} / ${d.litmas.diproses} / ${d.litmas.selesai}</b></td></tr>
      <tr><td>Sidang TPP bulan ini</td><td><b>${d.sidangBulanIni}</b></td></tr>
      <tr><td>Pelanggaran bulan ini</td><td><b>${d.pelanggaranBulanIni}</b></td></tr>
      <tr><td>Klien selesai bulan ini</td><td><b>${d.selesaiBulanIni}</b></td></tr>
    </tbody></table>
    <h3>Per Program</h3><table class="print-table"><thead><tr><th>Program</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Jumlah</th></tr></thead><tbody>${(d.perProgram || []).map(p => `<tr><td>${esc(programLabel(p.program))}</td><td>${p.aktif || 0}</td><td>${p.berakhir || 0}</td><td><b>${p.jumlah}</b></td></tr>`).join('')}</tbody></table>
    ${isPK ? '' : `<h3>Per Kecamatan</h3><table class="print-table"><thead><tr><th>Kecamatan</th><th>Aktif Bimbingan</th><th>Berakhir — Arsip</th><th>Jumlah</th></tr></thead><tbody>${(d.perKecamatan || []).map(k => `<tr><td>${esc(k.nama)}</td><td>${k.aktif || 0}</td><td>${k.berakhir || 0}</td><td><b>${k.jumlah}</b></td></tr>`).join('')}</tbody></table>`}
    <p class="muted small">Rekap administratif; keputusan hukum tetap pejabat berwenang.</p>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat laporan: ${esc(e.message)}</div>`; }
}

/* ---------- 7. Agenda & Pengingat ---------- */
const AG = { dari: todayISO(0), sampai: todayISO(7), pk_id: '' };
async function renderAgenda(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Agenda &amp; Pengingat</h2><p class="muted" style="margin:0">Tenggat Litmas, jadwal, sidang, akhir bimbingan. Klik untuk membuka.</p></div></div>
    <div class="toolbar">
      <div><label style="margin:0 0 3px">Dari</label><input type="date" id="agDari" value="${AG.dari}" onchange="AG.dari=this.value; loadAgendaList()"></div>
      <div><label style="margin:0 0 3px">Sampai</label><input type="date" id="agSampai" value="${AG.sampai}" onchange="AG.sampai=this.value; loadAgendaList()"></div>
      <select onchange="AG.pk_id=this.value; loadAgendaList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(AG.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
    </div>
    <div id="agendaList">${skeletonSection('daftar')}</div>
  </div>`;
  loadAgendaList();
}
async function loadAgendaList() {
  const el = $('#agendaList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  const qs = new URLSearchParams();
  if (AG.dari) qs.set('dari', AG.dari);
  if (AG.sampai) qs.set('sampai', AG.sampai);
  if (AG.pk_id) qs.set('pk_id', AG.pk_id);
  try {
    const d = await api('/api/agenda?' + qs.toString());
    const items = Array.isArray(d) ? d : [];
    if (!items.length) { el.innerHTML = emptyState('📅', 'Tidak ada agenda pada rentang ini', 'Ubah rentang tanggal atau filter PK.'); return; }
    const groups = {};
    items.forEach(a => { (groups[a.tanggal] = groups[a.tanggal] || []).push(a); });
    el.innerHTML = Object.keys(groups).sort().map(tgl => {
      const dayUrg = groups[tgl].some(a => a.urgensi === 'Lewat' || a.urgensi === 'Hari ini') ? 'danger' : groups[tgl].some(a => a.urgensi === 'Segera') ? 'warn' : '';
      return `<div class="agenda-date"><b>${new Date(tgl + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b> <span class="badge ${dayUrg}">${groups[tgl].length} agenda</span></div>`
        + groups[tgl].map(a => `<div class="list-row clickable" onclick="agendaGo('${esc(a.ref_type)}', ${a.ref_id})"><div class="grow"><b>${esc(a.jenis)}</b> — ${esc(a.judul)}${a.turunan ? ' <span class="badge gold" title="Jadwal turunan wajib lapor bulanan.">Turunan</span>' : ''}<div class="meta">${a.klien_nama ? esc(a.klien_nama) : 'Tanpa klien terkait'}</div></div>${agendaUrgencyBadge(a.urgensi)}</div>`).join('');
    }).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat agenda: ${esc(e.message)}</div>`; }
}

/* ================= MONALISA v1.4 — Registrasi & Tugas PK ================= */
const REG_TAHAP = ['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']; // v1.86
const REG_TAHAP_LABEL = { DITERIMA: 'Diterima', VERIFIKASI_DOKUMEN: 'Verifikasi Dokumen', TERDAFTAR: 'Terdaftar', PENJAMIN: 'Penjamin', LAYANAN: 'Layanan', PK_DITUGASKAN: 'PK Ditugaskan', SELESAI: 'Registrasi Selesai', DITOLAK: 'Ditolak', DIBATALKAN: 'Dibatalkan' }; // v1.86
const REG_TAHAP_BADGE = { DITERIMA: 'info', VERIFIKASI_DOKUMEN: 'info', TERDAFTAR: 'violet', PENJAMIN: 'violet', LAYANAN: 'gold', PK_DITUGASKAN: 'gold', SELESAI: '', DITOLAK: 'danger', DIBATALKAN: 'slate' }; // v1.86
const JENIS_MASUK_LIST = ['PERMINTAAN_LITMAS', 'PERMINTAAN_PENDAMPINGAN', 'PENYERAHAN_PUTUSAN', 'SK_PB', 'PELIMPAHAN', 'POS_BAPAS'];
const JENIS_MASUK_LABEL = { PERMINTAAN_LITMAS: 'Permintaan Litmas', PERMINTAAN_PENDAMPINGAN: 'Permintaan Pendampingan', PENYERAHAN_PUTUSAN: 'Penyerahan Putusan', SK_PB: 'SK PB', PELIMPAHAN: 'Pelimpahan', POS_BAPAS: 'Pos Bapas' };
const REG_KELOLA = ['KASUBSI_REGISTRASI', 'ADMIN_TU']; // v1.47 input registrasi hanya Bagian Registrasi/Admin TU (Operator Registrasi lewat bisaBagianRegistrasi)
const REGF = { tahap: '', jenis_masuk: '', q: '', kategori: '', penjamin: '', layanan: '' }; // v1.83 filter kategori/penjamin/layanan
let REG_ROWS = [], REG_CUR = null;
const REG_WIZ_STEPS = ['Data Klien', 'Penjamin', 'Assign Layanan + Penunjukan PK']; // v1.68 — penunjukan PK di langkah Assign, tanpa langkah terpisah
let REGW = null;
function freshRegW() {
  return {
    regId: null, loaded: false, step: 0, klienId: null, klien: null, modeKlien: 'baru', modeUbah: false, // v1.82 mode Ubah Data dari list Registrasi
    jenisMasuk: 'PERMINTAAN_LITMAS', tglDiterima: todayISO(0), pemohon: '', petugas: (ME && ME.nama) || '', catatan: '',
    // v1.22 — dasar hukum registrasi klien aktif (Q2/Q3/Q4) + jembatan finalisasi.
    dasarHukum: { jenis: 'SK_PB', nomor: '', tanggal: '', penerbit: '', dokumenId: '' },
    finalisasiId: null,
    jenisPenyerahan: 'LITMAS', lokasiSerah: 'Bapas Induk',
    penjamin: [], penjaminSkipped: false, penjaminSkippedAlasan: '',
    layanan: [], layananTerakhir: null, dokumenUsulanId: null, dokumenUsulanFile: null,
    layananForm: { tahap: '', jenis: '', program: '', jenisLitmas: '', tglMulai: todayISO(0), noPermintaan: '', pemohon: '', jam: '' },
    pkId: '', jenisTugas: '', deskripsiTugas: '', deadlineTugas: '',
    // v1.59 — satu sesi wizard satu kunci: kiriman ulang memakai
    // baris registrasi yang sama, tidak dobel per episode.
    kunciIdempoten: 'wiz-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10),
  };
}
function regTahapBadge(t) { return `<span class="badge ${REG_TAHAP_BADGE[t] || 'slate'}">${esc(REG_TAHAP_LABEL[t] || t || '-')}</span>`; }
function tugasStatusBadge(s) {
  return s === 'SELESAI' ? '<span class="badge">Tugas Selesai</span>'
    : s === 'DIPROSES' ? '<span class="badge info">Tugas Diproses</span>'
    : '<span class="badge warn">Tugas Baru</span>';
}
// v1.83 — badge tugas satu pintu semua permukaan (Detail
// Registrasi, Tugas Saya, Detail Tugas, Tugas PK pejabat, Profil
// 360): tugas episode Litmas berlabel progres Litmas turunan
// server (Pelaksanaan PK/Anev/Sidang TPP/…), "Alur Selesai" hanya
// sesudah laporan final Srikandi ter-upload (v1.77) — bukan
// "Tugas Selesai" dari status tersimpan. Tugas tanpa Litmas tetap
// badge status tugasnya.
function tugasBadgeHTML(t) {
  if (t && t.progres_litmas_label) {
    return `<span class="badge ${t.progres_litmas_label === 'Alur Selesai' ? '' : 'info'}">${esc(t.progres_litmas_label)}</span>`;
  }
  return tugasStatusBadge(t && (t.status_turunan || t.status));
}
/* v1.4 (butir 4): registrasi cepat dari wizard Klien dicatat juga di modul Registrasi — best-effort */
async function catatRegistrasiCepat(b, klienId) {
  try {
    const jm = { LITMAS: 'PERMINTAAN_LITMAS', PENDAMPINGAN: 'PERMINTAAN_PENDAMPINGAN', PUTUSAN_HAKIM: 'PENYERAHAN_PUTUSAN', SK_PB: 'SK_PB', PELIMPAHAN: 'PELIMPAHAN' }[b.jenis_penyerahan] || 'PENYERAHAN_PUTUSAN';
    const r = await api('/api/registrasi', { method: 'POST', body: JSON.stringify({ jenis_masuk: jm, tgl_diterima: todayISO(0), pemohon: '', petugas_penerima: (ME && ME.nama) || '', catatan: b.catatan || '' }) });
    if (!r || !r.id) return;
    await api('/api/registrasi/' + r.id, { method: 'PUT', body: JSON.stringify({ klien_id: klienId }) });
    // v1.47 — tahap berjalan berurutan (tidak lompat DITERIMA->SELESAI);
    // berhenti di tahap yang prasyaratnya belum terpenuhi.
    // v1.48 — tahap otomatis: ikat klien di atas sudah menaikkan ke
    // TERDAFTAR; penjamin dilewati beralasan menaikkan ke PENJAMIN.
    // Layanan/PK menyusul lewat wizard (assign + tugas menyinkronkan).
    for (const langkah of [
      { tahap: 'PENJAMIN', penjamin_dilewati: 1, penjamin_dilewati_alasan: 'Registrasi cepat dari tambah klien manual — penjamin dilengkapi di Profil Klien 360' },
    ]) {
      try { await api('/api/registrasi/' + r.id + '/tahap', { method: 'PUT', body: JSON.stringify(langkah) }); }
      catch (e) { break; }
    }
  } catch (e) { console.warn('v1.4: registrasi cepat tidak tercatat di modul Registrasi:', e.message); }
}

/* ---------- Dashboard v1.4: Antrean Registrasi & Tugas ---------- */
function dashboardRegTugasHTML(d) {
  const isPK = bisaTugasSaya(); // v1.65 tombol Lihat Tugas Saya hanya PK
  if (isPK) {
    const tb = d.tugasBaru;
    if (!tb) return '';
    const items = (tb.items || []).slice(0, 5);
    return `<div class="card anim-in-2"><div class="card-head"><h3>📋 Tugas Baru untuk Anda</h3><span class="badge ${tb.jumlah ? 'warn' : ''}">${tb.jumlah} tugas baru</span></div>
      ${items.length ? items.map(t => `<div class="list-row"><div class="grow"><b>${esc(t.jenis_tugas)}</b> — ${esc(t.klien_nama || '-')}<div class="meta">Tenggat ${fmtTgl(t.deadline)}</div></div>${urgencyBadge(t.deadline)}</div>`).join('') : '<p class="muted small">Tidak ada tugas baru. Tugas dari Penunjukan PK Bagian Registrasi akan muncul di sini.</p>'}
      <p><button class="primary sm" onclick="show('tugas-saya')">Lihat Tugas Saya →</button></p>
      <p class="hint" style="margin:0">Menyelesaikan tugas Litmas menandai Litmas siap di-review; status Litmas tetap diubah sendiri oleh PK di modul Litmas.</p></div>`;
  }
  const ant = d.antreanRegistrasi, tb = d.tugasBaru;
  if (!ant && !tb) return '';
  const counts = {};
  (ant || []).forEach(x => { counts[x.tahap] = (counts[x.tahap] || 0) + (x.jumlah || 0); });
  const totalAnt = Object.values(counts).reduce((a, b) => a + b, 0);
  const items = tb ? (tb.items || []).slice(0, 5) : [];
  return `<div class="grid-2">
    <div class="card anim-in-2"><div class="card-head"><h3>📥 Antrean Registrasi</h3><span class="badge ${totalAnt ? 'warn' : ''}">${totalAnt} dalam antrean</span></div>
      ${totalAnt ? `<div class="grid" style="margin-top:6px">${['DITERIMA', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN'].map(t => counts[t] ? `<div style="background:var(--canvas-soft);border-radius:12px;padding:10px 12px"><b>${counts[t]}</b> <span class="small muted">${REG_TAHAP_LABEL[t]}</span></div>` : '').join('')}</div>` : '<p class="muted small">Antrean registrasi kosong.</p>'}
      <p><button class="primary sm" onclick="show('registrasi')">Buka Registrasi →</button></p></div>
    <div class="card anim-in-2"><div class="card-head"><h3>📋 Tugas PK Baru</h3><span class="badge ${tb && tb.jumlah ? 'warn' : ''}">${tb ? tb.jumlah : 0} tugas baru</span></div>
      ${items.length ? items.map(t => `<div class="list-row"><div class="grow"><b>${esc(t.jenis_tugas)}</b> — ${esc(t.klien_nama || '-')}<div class="meta">PK: ${esc(t.pk_nama || '-')} • Tenggat ${fmtTgl(t.deadline)}</div></div>${urgencyBadge(t.deadline)}</div>`).join('') : '<p class="muted small">Tidak ada tugas PK baru.</p>'}
      <p><button class="primary sm" onclick="show('tugas-pk')">Lihat Tugas PK →</button></p></div>
  </div>`;
}

/* ---------- Antrean Registrasi ---------- */
// v1.83 (tambahan Fayhsa) — filter menu Registrasi: kategori
// klien, penjamin, jenis layanan (dropdown di toolbar + pencarian
// teks). v1.87: kartu statistik ketiganya dihapus atas permintaan
// Fayhsa — filter tetap jalan lewat dropdown existing;
// regStatistik() dipertahankan hanya untuk opsi dropdown layanan.
function regPenjaminStatus(r) {
  return r.penjamin_status || (r.penjamin_nama ? 'ADA' : (r.penjamin_dilewati ? 'DILEWATI' : 'BELUM'));
}
function regLayananJenis(r) { return r.layanan_jenis || 'Belum assign'; }
function regStatistik(rows) {
  const kategori = { Dewasa: 0, Anak: 0, TANPA: 0 };
  const penjamin = { ADA: 0, BELUM: 0, DILEWATI: 0 };
  const layanan = {};
  (rows || []).forEach(r => {
    if (r.klien_kategori === 'Dewasa' || r.klien_kategori === 'Anak') kategori[r.klien_kategori]++;
    else kategori.TANPA++;
    penjamin[regPenjaminStatus(r)]++;
    const j = regLayananJenis(r);
    layanan[j] = (layanan[j] || 0) + 1;
  });
  return { total: (rows || []).length, kategori, penjamin,
    layanan: Object.entries(layanan).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
}
async function renderRegistrasi(v) {
  let rows = [];
  try { rows = pagedRows(await api('/api/registrasi')).rows; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat antrean registrasi: ${esc(e.message)}</div><p class="muted small">Coba muat ulang; bila tetap gagal, hubungi Admin TU.</p>`; return; }
  REG_ROWS = rows;
  const counts = {}; REG_TAHAP.forEach(t => counts[t] = 0);
  rows.forEach(r => { if (counts[r.tahap] !== undefined) counts[r.tahap]++; });
  const aktif = rows.filter(r => !['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(r.tahap)).length; // v1.86
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Registrasi</h2><p class="muted" style="margin:0">Klien → penjamin → layanan → PK. Langkah berubah otomatis mengikuti langkah wizard. Klik baris untuk lanjut.</p></div>
    ${bisaBagianRegistrasi() ? `<button class="gold" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button>` : ''}</div>
    <div class="grid" style="margin-top:14px">
      ${['DITERIMA', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN'].map(t => `<div class="stat tahap-card ${REGF.tahap === t ? 'selected' : ''}" data-tahap="${t}" onclick="regFilterTahap('${t}')"><b data-count="${counts[t]}">0</b><span>${REG_TAHAP_LABEL[t]}</span><div class="stat-sub">${t === 'DITERIMA' ? 'berkas baru masuk' : t === 'TERDAFTAR' ? 'klien sudah terdaftar' : t === 'PENJAMIN' ? 'penjamin selesai' : t === 'LAYANAN' ? 'layanan ter-assign' : 'PK ditugaskan'}</div></div>`).join('')}
    </div>
    <p class="hint" style="margin-top:10px">${aktif} registrasi aktif • ${counts.SELESAI} selesai • ${counts.DITOLAK} ditolak${counts.DIBATALKAN ? ' • ' + counts.DIBATALKAN + ' dibatalkan' : ''}</p>
    <div class="toolbar">
      <div class="search"><input placeholder="Cari klien / no registrasi / penjamin / layanan…" value="${esc(REGF.q)}" oninput="REGF.q=this.value; debounced('reg', renderRegistrasiTable)"></div>
      <select id="regFilterTahap" onchange="REGF.tahap=this.value; syncRegTahapCards(); renderRegistrasiTable()"><option value="">Semua langkah</option>${REG_TAHAP.filter(t => t !== 'VERIFIKASI_DOKUMEN').map(t => `<option value="${t}" ${REGF.tahap === t ? 'selected' : ''}>${REG_TAHAP_LABEL[t]}</option>`).join('')}</select>
      <select onchange="REGF.jenis_masuk=this.value; renderRegistrasiTable()"><option value="">Semua jenis masuk</option>${JENIS_MASUK_LIST.map(j => `<option value="${j}" ${REGF.jenis_masuk === j ? 'selected' : ''}>${JENIS_MASUK_LABEL[j]}</option>`).join('')}</select>
      <select id="regFilterKategori" onchange="REGF.kategori=this.value; renderRegistrasiTable()"><option value="">Semua kategori klien</option>${[['Dewasa', 'Klien Dewasa'], ['Anak', 'Klien Anak'], ['TANPA', 'Tanpa kategori / belum terikat']].map(([v2, l]) => `<option value="${v2}" ${REGF.kategori === v2 ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="regFilterPenjamin" onchange="REGF.penjamin=this.value; renderRegistrasiTable()"><option value="">Semua penjamin</option>${[['ADA', 'Ada penjamin'], ['BELUM', 'Belum ada penjamin'], ['DILEWATI', 'Penjamin dilewati']].map(([v2, l]) => `<option value="${v2}" ${REGF.penjamin === v2 ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="regFilterLayanan" onchange="REGF.layanan=this.value; renderRegistrasiTable()"><option value="">Semua jenis layanan</option>${regStatistik(rows).layanan.map(([j]) => `<option value="${esc(j)}" ${REGF.layanan === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}</select>
    </div>
    <div id="regList"></div>
  </div>`;
  animateCounters(v);
  renderRegistrasiTable();
}
function syncRegTahapCards() { document.querySelectorAll('.tahap-card').forEach(c => c.classList.toggle('selected', c.dataset.tahap === REGF.tahap)); }
function regFilterTahap(t) {
  REGF.tahap = REGF.tahap === t ? '' : t;
  const sel = document.getElementById('regFilterTahap'); if (sel) sel.value = REGF.tahap;
  syncRegTahapCards();
  renderRegistrasiTable();
}
function renderRegistrasiTable() {
  const el = $('#regList'); if (!el) return;
  const q = (REGF.q || '').toLowerCase();
  const rows = REG_ROWS.filter(r =>
    (!REGF.tahap || r.tahap === REGF.tahap) &&
    (!REGF.jenis_masuk || r.jenis_masuk === REGF.jenis_masuk) &&
    (!REGF.kategori || (REGF.kategori === 'TANPA' ? !r.klien_kategori : r.klien_kategori === REGF.kategori)) &&
    (!REGF.penjamin || regPenjaminStatus(r) === REGF.penjamin) &&
    (!REGF.layanan || regLayananJenis(r) === REGF.layanan) &&
    (!q || [r.klien_nama, r.klien_no_registrasi, r.klien_no_register_lama, noRegTampil(r),
      r.penjamin_nama, r.penjamin_hubungan, regLayananJenis(r), r.layanan_program, r.pemohon]
      .some(x => String(x || '').toLowerCase().includes(q))));
  if (!rows.length) { el.innerHTML = emptyState('📥', 'Tidak ada registrasi yang cocok', 'Coba ubah kata kunci atau hapus filter langkah / kategori / penjamin / layanan.', bisaBagianRegistrasi() ? `<p><button class="gold sm" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button></p>` : ''); return; }
  el.innerHTML = `<div class="table-wrap reg-table-wrap"><table class="reg-table"><thead><tr><th>No</th><th>Tgl Diterima</th><th>Klien</th><th>No Registrasi</th><th>Jenis Masuk</th><th>Tahap</th><th>Petugas Penerima</th><th></th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr class="clickable" onclick="show('registrasi', ${r.id})">
    <td>${i + 1}</td><td>${fmtTgl(r.tgl_diterima)}</td>
    <td><b>${esc(r.klien_nama || '—')}</b>${r.klien_kategori ? ' ' + kategoriBadge(r.klien_kategori) : ''}<div class="meta">Layanan: ${esc(regLayananJenis(r))}${r.layanan_program ? ' • ' + esc(programLabel(r.layanan_program)) : ''}<br>Penjamin: ${esc(r.penjamin_nama || (regPenjaminStatus(r) === 'DILEWATI' ? 'dilewati' : 'belum ada'))}${r.penjamin_hubungan ? ' (' + esc(r.penjamin_hubungan) + ')' : ''}</div></td><td>${esc(noRegTampil(r) || '—')}</td>
    <td>${esc(JENIS_MASUK_LABEL[r.jenis_masuk] || r.jenis_masuk || '-')}</td>
    <td>${regTahapBadge(r.tahap)}</td><td>${esc(r.petugas_penerima || '-')}</td>
    <td><div class="btn-row">${bisaBagianRegistrasi() && !['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(r.tahap) ? `<button class="primary sm" onclick="event.stopPropagation(); regLanjutkan(${r.id})">Lanjutkan →</button>` : ''}${bisaBagianRegistrasi() && r.klien_id && r.tahap !== 'DIBATALKAN' ? `<button class="ghost sm" onclick="event.stopPropagation(); regUbahData(${r.id})">Ubah Data</button>` : ''}${regAksiSalahPilihHTML(r, 'list')}<button class="ghost sm" onclick="event.stopPropagation(); show('registrasi', ${r.id})">Lihat</button></div></td></tr>`).join('')}
  </tbody></table></div>`;
}
function regStepForTahap(tahap, hasKlien) {
  // v1.48 — wizard 4 langkah; registrasi lama DITERIMA/VERIFIKASI_DOKUMEN
  // masuk langkah Data Klien (atau Penjamin bila klien sudah terikat).
  switch (tahap) {
    case 'DITERIMA': case 'VERIFIKASI_DOKUMEN': return hasKlien ? 1 : 0;
    case 'TERDAFTAR': case 'PENJAMIN': return hasKlien ? 1 : 0;
    case 'LAYANAN': return 2;
    case 'PK_DITUGASKAN': return 3;
    default: return 0;
  }
}
function regLanjutkan(id) {
  const r = (REG_ROWS || []).find(x => x.id === id) || (REG_CUR && REG_CUR.id === id ? REG_CUR : null);
  const hasKlien = r ? !!(r.klien_id || (r.klien && r.klien.id)) : false;
  show('registrasi-wizard', { id, step: r ? regStepForTahap(r.tahap, hasKlien) : 0, ubah: false });
}
// v1.82 — Ubah Data dari list Registrasi (khusus Bagian Registrasi):
// wizard yang sama terbuka terisi data klien/penjamin/layanan
// registrasi ini dalam mode ubah (tab bebas diklik, simpan per tab
// lewat jalur existing; tanpa klien/episode duplikat).
function regUbahData(id) {
  if (!bisaBagianRegistrasi()) { toast('Ubah Data hanya untuk Bagian Registrasi.', 'err'); return; }
  show('registrasi-wizard', { id, step: 0, ubah: true });
}
// v1.86 — salah pilih klien saat register layanan: dua jalan
// keluar khusus Bagian Registrasi + Admin TU, hanya registrasi
// belum selesai dan belum assign layanan (tahap sebelum Layanan;
// server penentu akhir). Sesudah assign tombol tidak tampil —
// koreksinya Ubah Assign Layanan / arsip salah input Admin TU.
function regBisaSalahPilih(r) {
  return bisaBagianRegistrasi() && r && ['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN'].includes(r.tahap);
}
function regAksiSalahPilihHTML(r, asal) {
  if (!regBisaSalahPilih(r)) return '';
  return `<button class="ghost sm" onclick="event.stopPropagation(); openGantiKlienModal(${r.id}, '${asal}')">Ganti Klien</button><button class="ghost sm" onclick="event.stopPropagation(); openBatalkanRegistrasiModal(${r.id}, '${asal}')">Batalkan Registrasi</button>`;
}
function regBarisDariId(id) {
  return (REG_ROWS || []).find(x => Number(x.id) === Number(id))
    || (REG_CUR && Number(REG_CUR.id) === Number(id) ? REG_CUR : null);
}
function regSegarkanSesudahSalahPilih(id, asal) {
  if (asal === 'detail') show('registrasi', id);
  else show('registrasi');
}
let _gkMode = 'ada';
function openGantiKlienModal(id, asal) {
  if (!bisaBagianRegistrasi()) { toast('Ganti Klien hanya untuk Bagian Registrasi.', 'err'); return; }
  _gkMode = 'ada'; window._gkRegId = id; window._gkAsal = asal; // v1.86 pakai klien lama dari cek nama
  const r = regBarisDariId(id) || {};
  const namaLama = r.klien_nama || (r.klien && r.klien.nama) || 'belum terikat klien';
  if (!REGW) REGW = freshRegW(); // form klien baru memakai form wizard yang sama
  const badan = () => `
    <p>Registrasi #${id} saat ini terikat ke <b>${esc(namaLama)}</b>. Ganti ke klien yang benar — data penyerahan dan penjamin episode ini mengikuti registrasi, klien salah pilih tidak dihapus.</p>
    <div class="btn-row" role="group" aria-label="Pilihan klien pengganti" style="margin-bottom:12px">
      <button type="button" class="${_gkMode === 'ada' ? 'primary' : 'ghost'}" onclick="_gkMode='ada'; openGantiKlienModalIsi(${id}, '${asal}')">Klien sudah ada</button>
      <button type="button" class="${_gkMode === 'baru' ? 'primary' : 'ghost'}" onclick="_gkMode='baru'; openGantiKlienModalIsi(${id}, '${asal}')">Klien baru</button>
    </div>
    <div id="gkIsi">${_gkMode === 'ada'
      ? klienPickerHTML('gkKlien', 'Klien yang benar <span class="req">*</span>')
      : regWizKlienFormHTML(null)}</div>
    <div style="margin-top:12px"><label>Alasan (tercatat, boleh kosong)</label>
    <input id="gkAlasan" placeholder="cth: Salah pilih klien saat registrasi layanan"></div>`;
  window._gkBadan = badan;
  openModal('Ganti Klien — Registrasi #' + id, badan(),
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="submitGantiKlien(${id}, '${asal}')">Ganti Klien</button>`);
}
function openGantiKlienModalIsi(id, asal) {
  const modalBody = document.getElementById('modalBody');
  if (!modalBody || !window._gkBadan) { openGantiKlienModal(id, asal); return; }
  // Render ulang badan modal supaya tombol mode + isian berganti.
  modalBody.innerHTML = window._gkBadan();
}
async function submitGantiKlien(id, asal) {
  const alasan = (document.getElementById('gkAlasan') || {}).value || '';
  let body;
  if (_gkMode === 'ada') {
    const kid = pickedKlien('gkKlien');
    if (!kid) { toast('Pilih klien yang benar dulu (ketik nama/no registrasi, lalu klik saran).', 'err'); return; }
    body = { klien_id: Number(kid), alasan: alasan.trim() || null };
  } else {
    const b = regWizKlienPayload();
    delete b.pk_id; delete b.asesmen_risiko; delete b.catatan;
    delete b.jenis_penyerahan; delete b.lokasi_serah_terima;
    if (!b.nama) { toast('Nama lengkap klien baru wajib diisi.', 'err'); return; }
    body = { klien: b, alasan: alasan.trim() || null };
  }
  try {
    const d = await api('/api/registrasi/' + id + '/ganti-klien', { method: 'POST', body: JSON.stringify(body) });
    closeModal();
    toast('Klien registrasi diganti ke ' + ((d.klien_baru && d.klien_baru.nama) || 'klien yang benar')
      + ((d.penjamin_dipindah && d.penjamin_dipindah.length) ? ' — penjamin ikut pindah: ' + d.penjamin_dipindah.join(', ') : '')
      + '. Lanjutkan registrasi seperti biasa.');
    regSegarkanSesudahSalahPilih(id, asal);
  } catch (e) { toast(e.message, 'err'); }
}
function openBatalkanRegistrasiModal(id, asal) {
  if (!bisaBagianRegistrasi()) { toast('Batalkan Registrasi hanya untuk Bagian Registrasi.', 'err'); return; }
  const r = regBarisDariId(id) || {};
  const nama = r.klien_nama || (r.klien && r.klien.nama) || 'belum terikat klien';
  openModal('Batalkan Registrasi #' + id,
    `<form id="batalRegForm" onsubmit="event.preventDefault(); submitBatalkanRegistrasi(${id}, '${asal}')">
      <p>Registrasi untuk <b>${esc(nama)}</b> dibatalkan dan tidak bisa dilanjutkan lagi. Data tidak dihapus — tetap tampil berstatus Dibatalkan untuk audit, klien/penjamin utuh.</p>
      <label>Alasan pembatalan <span class="req">*</span></label>
      <textarea id="batalRegAlasan" rows="3" placeholder="cth: Salah pilih klien, registrasi dibuat ulang untuk klien yang benar" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Tidak Jadi</button><button class="primary" onclick="document.getElementById('batalRegForm').requestSubmit()">Batalkan Registrasi</button>`);
}
async function submitBatalkanRegistrasi(id, asal) {
  const alasan = ((document.getElementById('batalRegAlasan') || {}).value || '').trim();
  if (!alasan) { toast('Alasan pembatalan wajib diisi.', 'err'); return; }
  try {
    await api('/api/registrasi/' + id + '/batalkan', { method: 'POST', body: JSON.stringify({ alasan }) });
    closeModal();
    toast('Registrasi #' + id + ' dibatalkan — tercatat untuk audit.');
    regSegarkanSesudahSalahPilih(id, asal);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Detail Registrasi ---------- */
async function renderRegistrasiDetail(v, id) {
  let r;
  try { r = await api('/api/registrasi/' + id); }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat detail registrasi: ${esc(e.message)}</div><p><button class="ghost" onclick="show('registrasi', undefined, {kembali:true})">← Kembali ke Antrean</button></p>`; return; }
  REG_CUR = r;
  const k = r.klien || null;
  // Backend menesting kedudukan/checklist/penjamin/tugas di dalam r.klien (klienDetail); tetap dukung bentuk top-level sesuai kontrak
  const kedudukan = r.kedudukan || (k && k.kedudukan) || [];
  const tugas = r.tugas || (k && k.tugas) || [];
  const penjamin = r.penjamin || (k && k.penjamin) || [];
  const isDone = r.tahap === 'SELESAI', isTolak = r.tahap === 'DITOLAK', isBatal = r.tahap === 'DIBATALKAN'; // v1.86
  v.innerHTML = `
  <div class="card anim-in-1">
    <button class="ghost sm noprint" onclick="show('registrasi', undefined, {kembali:true})">← Kembali ke Antrean</button>
    <div class="card-head" style="margin-top:10px"><div><h2>Registrasi #${r.id} ${regTahapBadge(r.tahap)}</h2>
    <p class="muted" style="margin:0">${esc(JENIS_MASUK_LABEL[r.jenis_masuk] || r.jenis_masuk || '-')} • Diterima ${fmtTgl(r.tgl_diterima)} • Petugas penerima: <b>${esc(r.petugas_penerima || '-')}</b></p></div>
    <span class="btn-row">${bisaBagianRegistrasi() && !isDone && !isTolak && !isBatal ? `<button class="gold" onclick="regLanjutkan(${r.id})">Lanjutkan Registrasi →</button>` : ''}${regAksiSalahPilihHTML(r, 'detail')}</span></div>
    <dl class="kv" style="margin-top:12px">
      <dt>Jenis masuk</dt><dd>${esc(JENIS_MASUK_LABEL[r.jenis_masuk] || r.jenis_masuk || '-')}</dd>
      <dt>Tanggal diterima</dt><dd>${fmtTgl(r.tgl_diterima)}</dd>
      <dt>Pemohon</dt><dd>${esc(r.pemohon || '-')}</dd>
      <dt>Petugas penerima</dt><dd>${esc(r.petugas_penerima || '-')}</dd>
      <dt>Catatan</dt><dd>${esc(r.catatan || '-')}</dd>
      ${r.finalisasi_id ? `<dt>Jembatan Srikandi</dt><dd>Dari Pengiriman Srikandi #${r.finalisasi_id} — registrasi klien aktif ini tertaut ke Litmas + sidang + laporan asalnya.</dd>` : ''}
      ${r.dasar_hukum_nomor ? `<dt>Dasar hukum</dt><dd><b>${esc(DASAR_HUKUM_JENIS_LABEL[r.dasar_hukum_jenis] || r.dasar_hukum_jenis || '-')}</b> — ${esc(r.dasar_hukum_nomor)}${r.dasar_hukum_tanggal ? ' (' + fmtTgl(r.dasar_hukum_tanggal) + ')' : ''}${r.dasar_hukum_penerbit ? ' • ' + esc(r.dasar_hukum_penerbit) : ''}${r.dasar_hukum_dokumen_id ? ` • ${tombolPreviewHTML('/api/dokumen/' + r.dasar_hukum_dokumen_id + '/download', 'Dokumen Penerimaan Klien', 'Dokumen Penerimaan Klien', 'linklike')}` : ''}</dd>` : ''}
      ${r.alasan_penolakan ? `<dt>Alasan penolakan (riwayat)</dt><dd>${esc(r.alasan_penolakan)}</dd>` : ''}
      ${isBatal ? `<dt>Dibatalkan</dt><dd><b>${esc(r.alasan_pembatalan || '-')}</b>${r.dibatalkan_oleh_nama ? ' — oleh ' + esc(r.dibatalkan_oleh_nama) : ''}${r.dibatalkan_pada ? ' • ' + fmtTgl(String(r.dibatalkan_pada).slice(0, 10)) : ''}<div class="meta">Registrasi ini tidak bisa dilanjutkan; data klien/penjamin tetap utuh untuk audit.</div></dd>` : ''}
      ${r.penjamin_dilewati ? `<dt>Penjamin dilewati</dt><dd>Ya — ${esc(r.penjamin_dilewati_alasan || 'tanpa alasan tercatat')}</dd>` : ''}
    </dl>
    <p class="hint" style="margin-top:12px">Langkah saat ini: <b>${esc(REG_TAHAP_LABEL[r.tahap] || r.tahap)}</b> — berubah otomatis mengikuti langkah wizard.</p>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Data Klien</h3>${k ? `<button class="primary sm" onclick="show('profil',${k.id})">Profil Klien 360 →</button>` : ''}</div>
    ${k ? `<dl class="kv"><dt>Nama</dt><dd><b>${esc(k.nama)}</b></dd><dt>No registrasi</dt><dd>${esc(noRegTampil(k) || '-')}</dd><dt>Kategori</dt><dd>${esc(k.kategori || '-')}</dd><dt>Program</dt><dd>${programLabel(k.jenis_program)}</dd><dt>PK</dt><dd>${esc(k.pk_nama || '-')}</dd></dl>` : '<p class="muted small">Belum ada klien yang terikat pada registrasi ini — lanjutkan registrasi ke langkah Data Klien.</p>'}
  </div>
  <div class="card anim-in-4"><div class="card-head"><h3>Penjamin</h3><span class="chip">${penjamin.length} penjamin</span></div>
    ${penjamin.length ? penjamin.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama || '-')}</b><div class="meta">Hubungan: ${esc(p.hubungan || '-')} • No HP: ${esc(p.no_telp || '-')}</div><div class="meta">Alamat: ${esc(p.alamat || '-')}${penjaminKelKec(p) ? ' • ' + esc(penjaminKelKec(p)) : ''}</div><div class="meta">${[p.agama, p.pendidikan_terakhir, p.pekerjaan].filter(Boolean).map(esc).join(' • ') || '-'}${p.no_ktp ? ' • KTP ' + esc(p.no_ktp) : ''}</div></div><span class="badge ${p.status === 'Aktif' ? '' : 'slate'}">${p.status === 'Aktif' ? 'Aktif' : 'Tidak Aktif (riwayat)'}</span></div>`).join('') : '<p class="muted small">Belum ada penjamin.</p>'}</div>
  <div class="card anim-in-5"><div class="card-head"><h3>Layanan / Kedudukan</h3><span class="chip">${kedudukan.length} kedudukan</span></div>
    ${kedudukan.length ? kedudukan.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.jenis || '-')}</b> — ${esc(programLabel(x.program))}<div class="meta">${esc(TAHAP_LABEL[x.tahap] || x.tahap || '')} • ${fmtTgl(x.tgl_mulai)} s.d. ${fmtTgl(x.tgl_akhir)} • PK: ${esc(x.pk_nama || '-')}</div></div><span class="badge ${labelStatusKedudukan(k, x) === 'Aktif' ? '' : 'slate'}">${esc(labelStatusKedudukan(k, x))}</span>${k && bisaUbahAssignLayanan() && x.status === 'Aktif' && !x.legacy_json && !x.no_register_lama ? `<button class="ghost sm noprint" onclick="openUbahAssignModal(${k.id}, ${x.id})">Ubah Assign Layanan</button>` : ''}</div>`).join('') : '<p class="muted small">Belum ada layanan yang di-assign.</p>'}</div>
  <div class="card anim-in-5"><div class="card-head"><h3>Tugas PK</h3><span class="chip">${tugas.length} tugas</span></div>
    ${tugas.length ? tugas.map(t => `<div class="list-row"><div class="grow"><b>${esc(t.jenis_tugas)}</b><div class="meta">PK: ${esc(t.pk_nama || '-')} • Tenggat ${fmtTgl(t.deadline)}</div></div>${tugasBadgeHTML(t)}</div>`).join('') : '<p class="muted small">Belum ada tugas PK.</p>'}</div>`;
}

/* ---------- Wizard Registrasi (4 langkah, v1.48) ---------- */
async function renderRegWizard(v, arg) {
  markNavActive('registrasi');
  await pastikanRefForm(); // v1.68 dropdown wizard berisi referensi sebelum tampil
  const a = arg || {};
  if (a.fresh) REGW = freshRegW();
  else if (a.id && (!REGW || REGW.regId !== a.id)) { REGW = freshRegW(); REGW.regId = a.id; REGW.step = Math.min(a.step || 0, 2); }
  else if (!REGW) { REGW = freshRegW(); }
  if (a.step !== undefined && !a.fresh) REGW.step = Math.min(a.step, 2); // v1.68 langkah lama Penunjukan PK = langkah Assign
  if (a.ubah !== undefined) REGW.modeUbah = !!a.ubah; // v1.82 refresh tanpa arg ubah mempertahankan mode
  if (REGW.regId && !REGW.loaded) {
    try {
      const r = await api('/api/registrasi/' + REGW.regId);
      REGW.loaded = true;
      REGW.jenisMasuk = r.jenis_masuk || REGW.jenisMasuk;
      REGW.tglDiterima = r.tgl_diterima || REGW.tglDiterima;
      REGW.pemohon = r.pemohon || '';
      REGW.petugas = r.petugas_penerima || REGW.petugas;
      REGW.catatan = r.catatan || '';
      // v1.22 — muat dasar hukum + jembatan finalisasi registrasi ini.
      REGW.dasarHukum = { jenis: r.dasar_hukum_jenis || 'SK_PB', nomor: r.dasar_hukum_nomor || '', tanggal: r.dasar_hukum_tanggal || '', penerbit: r.dasar_hukum_penerbit || '', dokumenId: r.dasar_hukum_dokumen_id || '' };
      REGW.finalisasiId = r.finalisasi_id || null;
      REGW.klienId = r.klien_id || (r.klien && r.klien.id) || null;
      REGW.klien = r.klien || null;
      REGW.modeKlien = REGW.klienId ? 'ada' : 'baru';
      REGW.penjaminSkipped = !!r.penjamin_dilewati;
      REGW.penjaminSkippedAlasan = r.penjamin_dilewati_alasan || '';
      if (r.klien) {
        REGW.jenisPenyerahan = r.klien.jenis_penyerahan || REGW.jenisPenyerahan;
        REGW.lokasiSerah = r.klien.lokasi_serah_terima || REGW.lokasiSerah;
      }
      REGW.penjamin = r.penjamin || (r.klien && r.klien.penjamin) || [];
      REGW.layanan = r.kedudukan || (r.klien && r.klien.kedudukan) || [];
      if (REGW.klienId && !REGW.klien) { try { REGW.klien = await api('/api/klien/' + REGW.klienId); } catch (e) {} }
      if (REGW.klienId && !REGW.penjamin.length) await regWizLoadPenjamin();
      if (REGW.klienId && (REGW.step >= 2 || REGW.modeUbah) && !REGW.layanan.length) await regWizLoadKedudukan();
      // v1.82 — mode ubah: detail klien segar satu sumber untuk
      // prefill Data Klien + daftar penjamin/layanan yang sama.
      if (REGW.modeUbah && REGW.klienId) {
        try {
          REGW.klien = await api('/api/klien/' + REGW.klienId);
          REGW.penjamin = REGW.klien.penjamin || REGW.penjamin;
          REGW.layanan = REGW.klien.kedudukan || REGW.layanan;
        } catch (e) { /* data registrasi yang sudah termuat tetap dipakai */ }
      }
      if (REGW.layanan.length && !REGW.layananTerakhir) {
        const last = REGW.layanan[REGW.layanan.length - 1];
        REGW.layananTerakhir = { jenis_layanan: last.jenis, program: last.program, tahap: last.tahap, kedudukan_id: last.id, litmas_id: last.litmas_id || null, jadwal_id: null, deadline: null };
      }
    } catch (e) { toast('Gagal memuat registrasi: ' + e.message, 'err'); }
  }
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>${REGW.modeUbah ? 'Ubah Data Registrasi' : 'Wizard Registrasi'} ${REGW.regId ? '— #' + REGW.regId : '(Baru)'}</h2>
    <p class="muted" style="margin:0">${REGW.modeUbah && REGW.klien ? esc(REGW.klien.nama) + ' (' + esc(noRegTampil(REGW.klien) || '-') + ') — tab bebas diklik; simpan per tab, nomor registrasi tidak berubah.' : 'Tab bebas diklik; isian tidak hilang.'}</p></div>
    <button class="ghost" onclick="show('registrasi', undefined, {kembali:true})">← Kembali ke Antrean</button></div>
    <div class="wizard-steps">${REG_WIZ_STEPS.map((s, i) => `<div class="wz-step ${i < REGW.step ? 'done' : i === REGW.step ? 'current' : ''}"><div class="wz-dot" onclick="regWizGo(${i})">${i < REGW.step ? '✓' : i + 1}</div><div class="wz-label">${s}</div></div>`).join('')}</div>
    <div class="wizard-body">${regWizStepHTML(REGW.step)}</div>
    <div class="wizard-foot">
      <button class="ghost" ${REGW.step === 0 ? 'disabled style="visibility:hidden"' : ''} onclick="regWizGo(${REGW.step - 1})">← Kembali</button>
      ${REGW.modeUbah
        ? (REGW.step === 0 ? `<button class="primary" onclick="regWizNext1()">Simpan Data Klien &amp; Lanjut: Penjamin →</button>`
          : REGW.step === 1 ? `<button class="primary" onclick="regWizNext2()">Lanjut: Assign Layanan →</button>`
          : `<span class="btn-row"><button class="ghost" onclick="regWizSelesaiUbah()">Selesai — Kembali ke Antrean</button><button class="gold" onclick="regWizSimpanUbahPenyerahan()">✓ Simpan Penyerahan Berkas</button></span>`)
        : (REGW.step === 0 ? `<button class="primary" onclick="regWizNext1()">Lanjut: Penjamin →</button>`
          : REGW.step === 1 ? `<button class="primary" onclick="regWizNext2()">Lanjut: Assign Layanan + Penunjukan PK →</button>`
          : `<button class="gold" onclick="regWizFinish()">✓ Penunjukan PK &amp; Selesaikan Registrasi</button>`)}
    </div>
  </div>`;
  if (REGW._pulihkanDraft) { REGW._pulihkanDraft = false; regWizPulihkanDraft(); }
  if (REGW.step === 2) regWizPenyerahanInfo();
}
function refreshRegWizard() { const v = $('#appView'); if (v && REGW) renderRegWizard(v, { id: REGW.regId, step: REGW.step }); }
function regWizStepHTML(step) {
  if (step === 0) return regWizStep1HTML(); // Data Klien
  if (step === 1) return regWizStep2HTML(); // Penjamin
  return regWizStep3HTML(); // v1.68 Assign Layanan + Penunjukan PK (satu langkah)
}
function regWizStepReady(s) {
  if (s === 0) return REGW.klienId ? { ok: true } : { ok: false, msg: 'Isi dan simpan Data Klien dulu.' };
  if (s === 1) {
    if (regWizPerluPenjamin() && !(REGW.penjamin || []).some(p => (p.status || 'Aktif') === 'Aktif') && !REGW.penjaminSkipped) return { ok: false, msg: 'Program integrasi wajib minimal 1 penjamin aktif.' };
    return { ok: true };
  }
  if (s === 2) return REGW.layananTerakhir ? { ok: true } : { ok: false, msg: 'Assign layanan dulu pada langkah Assign Layanan.' };
  return { ok: true };
}
// v1.68 — tab wizard bebas diklik bolak-balik (tidak tergantung
// isian sebelumnya); isian yang belum tersimpan tidak hilang saat
// pindah tab, validasi ditegakkan saat simpan/assign.
function regWizSimpanDraft() {
  if (!REGW) return;
  REGW.draftIsian = REGW.draftIsian || {};
  const draft = {};
  document.querySelectorAll('.wizard-body input[id], .wizard-body select[id], .wizard-body textarea[id]').forEach(el => {
    if (el.type === 'file') return;
    draft[el.id] = el.type === 'checkbox' ? el.checked : el.value;
  });
  REGW.draftIsian[REGW.step] = draft;
}
function regWizPulihkanDraft() {
  const draft = REGW && REGW.draftIsian && REGW.draftIsian[REGW.step];
  if (!draft) return;
  for (const [id, nilai] of Object.entries(draft)) {
    const el = document.getElementById(id);
    if (!el || el.type === 'file') continue;
    if (el.type === 'checkbox') el.checked = !!nilai;
    else if (nilai !== '' && nilai !== null && nilai !== undefined) el.value = nilai;
  }
}
function regWizGo(i) {
  if (!REGW || i < 0 || i > 2) return; // v1.68 tiga langkah, bebas diklik
  if (i === REGW.step) return;
  regWizSimpanDraft();
  REGW.step = i;
  REGW._pulihkanDraft = true;
  refreshRegWizard();
}
/* --- Penyerahan berkas (bagian langkah Assign Layanan, v1.51) --- */
function regWizPenerimaanHTML() {
  // v1.51 — isian penyerahan di Assign Layanan hanya empat:
  // jenis penyerahan, pemohon, tanggal diterima, lokasi serah terima.
  // Jenis masuk diturunkan dari jenis penyerahan; dasar hukum hanya
  // tampil untuk SK PB / Penetapan-Putusan Hakim (gerbang pembimbingan).
  const w = REGW;
  return `<div class="section-label" style="margin-top:0">1. Penyerahan Berkas</div>
  <div class="form-grid">
    <div><label>Jenis penyerahan <span class="req">*</span></label><select id="wJenisPenyerahan" onchange="REGW.jenisPenyerahan=this.value; regWizPenyerahanInfo()">${Object.entries(JENIS_PENYERAHAN_LABEL).map(([v, l]) => `<option value="${v}" ${w.jenisPenyerahan === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div><label>Pemohon <span class="req">*</span></label><input id="wPemohon" placeholder="cth: PN ${esc(INST.kota)} / Lapas …" value="${esc(w.pemohon)}" list="dl-upt-aph" oninput="REGW.pemohon=this.value"></div>
    <div><label>Tanggal diterima <span class="req">*</span></label><input id="wTglDiterima" type="date" value="${esc(w.tglDiterima)}" onchange="REGW.tglDiterima=this.value"></div>
    <div><label>Nomor surat masuk</label><input id="wNoSuratMasuk" placeholder="Nomor surat masuk penyerahan" value="${esc(w.noSuratMasuk || '')}" oninput="REGW.noSuratMasuk=this.value"></div>
    <div><label>Tanggal surat masuk</label><input id="wTglSuratMasuk" type="date" value="${esc(w.tglSuratMasuk || '')}" onchange="REGW.tglSuratMasuk=this.value"></div>
    <div><label>Lokasi serah terima</label><select id="wLokasiSerah" onchange="REGW.lokasiSerah=this.value; regWizPenyerahanInfo()"><option ${w.lokasiSerah === 'Bapas Induk' ? 'selected' : ''}>Bapas Induk</option><option ${w.lokasiSerah === 'Pos Bapas' ? 'selected' : ''}>Pos Bapas</option></select></div>
  </div>
  <p class="hint" id="wPenyerahanInfo"></p>
  <div id="wWrapPosBapas" class="hidden"><div class="notice"><b>Pos Bapas:</b> BAST + dokumentasi; dokumen ke Bapas maks 10 hari kerja.</div></div>
  ${w.finalisasiId ? `<div class="notice" style="margin-top:10px">Dari Pengiriman Srikandi <b>#${w.finalisasiId}</b> — registrasi klien aktif ini tertaut ke Litmas + sidang + laporan asalnya.</div>` : ''}
  <div id="wWrapDasarHukum" class="${['SK_PB', 'PENYERAHAN_PUTUSAN'].includes(w.jenisMasuk) ? '' : 'hidden'}">
    <div class="section-label">Dasar hukum klien aktif (wajib untuk SK PB / Penetapan-Putusan Hakim)</div>
    <div class="form-grid">
      <div><label>Jenis dasar hukum <span class="req">*</span></label><select id="wDhJenis" onchange="REGW.dasarHukum.jenis=this.value">${DASAR_HUKUM_JENIS.map(j => `<option value="${j}" ${(w.dasarHukum || {}).jenis === j ? 'selected' : ''}>${DASAR_HUKUM_JENIS_LABEL[j]}</option>`).join('')}</select></div>
      <div><label>Nomor SK / penetapan / putusan <span class="req">*</span></label><input id="wDhNomor" placeholder="cth: PAS-1234.PK.05.09 Tahun 2026" value="${esc((w.dasarHukum || {}).nomor || '')}" oninput="REGW.dasarHukum.nomor=this.value"></div>
      <div><label>Tanggal dokumen <span class="req">*</span></label><input id="wDhTanggal" type="date" value="${esc((w.dasarHukum || {}).tanggal || '')}" onchange="REGW.dasarHukum.tanggal=this.value"></div>
      <div><label>Penerbit <span class="req">*</span></label><select id="wDhPenerbit" onchange="REGW.dasarHukum.penerbit=this.value">${opsiNamaRef(REFS.penerbit_dasar_hukum, (w.dasarHukum || {}).penerbit, '— pilih penerbit —')}</select></div>
    </div>
    <p class="hint">Nomor dari Dokumen Penerimaan Klien.</p>
  </div>`;
}
function regWizPenyerahanInfo() {
  const jEl = document.getElementById('wJenisPenyerahan'), lEl = document.getElementById('wLokasiSerah');
  const info = document.getElementById('wPenyerahanInfo'), wrap = document.getElementById('wWrapPosBapas');
  if (!jEl) return;
  const wajib = ['PUTUSAN_HAKIM', 'SK_PB', 'PELIMPAHAN'].includes(jEl.value);
  // v1.51 — jenis masuk diturunkan dari jenis penyerahan (bukan isian tersendiri).
  REGW.jenisMasuk = { LITMAS: 'PERMINTAAN_LITMAS', PENDAMPINGAN: 'PERMINTAAN_PENDAMPINGAN', PUTUSAN_HAKIM: 'PENYERAHAN_PUTUSAN', SK_PB: 'SK_PB', PELIMPAHAN: 'PELIMPAHAN' }[jEl.value] || REGW.jenisMasuk;
  const dhWrap = document.getElementById('wWrapDasarHukum');
  if (dhWrap) dhWrap.classList.toggle('hidden', !['SK_PB', 'PENYERAHAN_PUTUSAN'].includes(REGW.jenisMasuk));
  if (info) info.textContent = wajib ? 'WAJIB sidik jari & foto.' : 'Tidak cap sidik jari (sesuai standar).';
  if (wrap) wrap.classList.toggle('hidden', !lEl || lEl.value !== 'Pos Bapas');
}
function regWizReadStep0() {
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  REGW.tglDiterima = v('wTglDiterima') || REGW.tglDiterima;
  REGW.pemohon = v('wPemohon');
  REGW.noSuratMasuk = v('wNoSuratMasuk');
  REGW.tglSuratMasuk = v('wTglSuratMasuk');
  REGW.jenisPenyerahan = v('wJenisPenyerahan') || REGW.jenisPenyerahan;
  REGW.jenisMasuk = { LITMAS: 'PERMINTAAN_LITMAS', PENDAMPINGAN: 'PERMINTAAN_PENDAMPINGAN', PUTUSAN_HAKIM: 'PENYERAHAN_PUTUSAN', SK_PB: 'SK_PB', PELIMPAHAN: 'PELIMPAHAN' }[REGW.jenisPenyerahan] || REGW.jenisMasuk;
  REGW.lokasiSerah = v('wLokasiSerah') || REGW.lokasiSerah;
  // v1.22 — dasar hukum (bila bagiannya tampil).
  if (!REGW.dasarHukum) REGW.dasarHukum = { jenis: 'SK_PB', nomor: '', tanggal: '', penerbit: '', dokumenId: '' };
  REGW.dasarHukum.jenis = v('wDhJenis') || REGW.dasarHukum.jenis;
  REGW.dasarHukum.nomor = v('wDhNomor');
  REGW.dasarHukum.tanggal = v('wDhTanggal');
  REGW.dasarHukum.penerbit = v('wDhPenerbit') || REGW.dasarHukum.penerbit;
}
// v1.48 — baris registrasi dibuat saat Data Klien disimpan (antrean tetap
// jalan, tahap DITERIMA -> TERDAFTAR otomatis saat klien terikat);
// isian penerimaan dilengkapi belakangan di langkah Assign Layanan.
async function regWizPastikanRegistrasi() {
  if (REGW.regId) return REGW.regId;
  const r = await api('/api/registrasi', { method: 'POST', body: JSON.stringify({ jenis_masuk: REGW.jenisMasuk || 'PERMINTAAN_LITMAS', tgl_diterima: REGW.tglDiterima || todayISO(0), pemohon: REGW.pemohon || '', petugas_penerima: REGW.petugas || (ME && ME.nama) || '', catatan: REGW.catatan || '', finalisasi_id: REGW.finalisasiId || null, klien_id: REGW.klienId || null, kunci_idempoten: REGW.kunciIdempoten || null }) });
  if (!r || !r.id) throw new Error('Server tidak mengembalikan id registrasi.');
  REGW.regId = r.id;
  return REGW.regId;
}
async function regWizSimpanPenerimaan() {
  regWizReadStep0();
  if (!REGW.jenisMasuk) throw new Error('Jenis masuk wajib dipilih.');
  if (!REGW.tglDiterima) throw new Error('Tanggal diterima wajib diisi.');
  if (['SK_PB', 'PENYERAHAN_PUTUSAN'].includes(REGW.jenisMasuk)) {
    const dh = REGW.dasarHukum || {};
    if (!dh.nomor || !dh.nomor.trim() || !dh.tanggal || !dh.penerbit) throw new Error('Dasar hukum wajib diisi: nomor + tanggal + penerbit (disalin dari Dokumen Penerimaan Klien).');
  }
  await regWizPastikanRegistrasi();
  const dhBody = ['SK_PB', 'PENYERAHAN_PUTUSAN'].includes(REGW.jenisMasuk) ? {
    dasar_hukum_jenis: (REGW.dasarHukum || {}).jenis || 'SK_PB',
    dasar_hukum_nomor: (REGW.dasarHukum || {}).nomor || '',
    dasar_hukum_tanggal: (REGW.dasarHukum || {}).tanggal || '',
    dasar_hukum_penerbit: (REGW.dasarHukum || {}).penerbit || '',
    dasar_hukum_dokumen_id: (REGW.dasarHukum || {}).dokumenId || null,
  } : {};
  await api('/api/registrasi/' + REGW.regId, { method: 'PUT', body: JSON.stringify({
    jenis_masuk: REGW.jenisMasuk, tgl_diterima: REGW.tglDiterima,
    pemohon: REGW.pemohon || '', petugas_penerima: REGW.petugas || '', catatan: REGW.catatan || '',
    jenis_penyerahan: REGW.jenisPenyerahan, lokasi_serah_terima: REGW.lokasiSerah,
    no_surat_masuk: REGW.noSuratMasuk || null, tgl_surat_masuk: REGW.tglSuratMasuk || null,
    ...dhBody,
  }) });
}
/* --- Langkah 1: Data Klien (baru / sudah ada, v1.48) --- */
function regWizModeKlienHTML() {
  const mode = REGW.modeKlien || 'baru';
  return `<div class="btn-row" role="group" aria-label="Pilihan klien" style="margin-bottom:14px">
    <button type="button" class="${mode === 'baru' ? 'primary' : 'ghost'}" onclick="REGW.modeKlien='baru'; refreshRegWizard()">Klien baru</button>
    <button type="button" class="${mode === 'ada' ? 'primary' : 'ghost'}" onclick="REGW.modeKlien='ada'; refreshRegWizard()">Klien sudah ada</button>
  </div>`;
}
// v1.82 — form Data Klien satu sumber: klien baru (kosong) dan
// mode Ubah Data (terisi data klien registrasi ini). Field + id
// sama persis, jadi payload simpan yang sama dipakai keduanya.
function regWizKlienFormHTML(k) {
  const v = k || {};
  const lahir = v.tgl_lahir ? String(v.tgl_lahir).slice(0, 10) : '';
  const residivis = v.residivis === 1 || v.residivis === '1' || v.residivis === true;
  return `<div class="section-label" style="margin-top:0">Identitas</div>
  <div class="form-grid">
    <div><label>Nama lengkap <span class="req">*</span></label><input id="wNama" placeholder="Nama lengkap klien" autocomplete="off" value="${esc(v.nama || '')}"${k ? '' : ` oninput="debounced('w-nama', () => saranNamaWizard('wNama','wNamaSaran'), 350)"`}><div id="wNamaSaran"></div></div>
    <div><label>NIK</label><input id="wNik" placeholder="16 digit NIK" maxlength="16" value="${esc(v.nik || '')}"></div>
    <div><label>Tempat lahir</label><input id="wTempatLahir" placeholder="cth: Jakarta" value="${esc(v.tempat_lahir || '')}"></div>
    <div><label>Tanggal lahir</label><input id="wLahir" type="date" value="${esc(lahir)}" onchange="perbaruiUmurOtomatis('wLahir','wUmurInfo','wKategori')"><p class="hint" id="wUmurInfo">${lahir ? 'Umur: ' + esc(umurLabel(lahir)) : 'Umur terisi otomatis dari tanggal lahir.'}</p></div>
    <div><label>Jenis kelamin</label><select id="wJk"><option value="L" ${v.jenis_kelamin === 'P' ? '' : 'selected'}>Laki-laki</option><option value="P" ${v.jenis_kelamin === 'P' ? 'selected' : ''}>Perempuan</option></select></div>
    <div><label>Kewarganegaraan</label><input id="wKewarganegaraan" placeholder="cth: Indonesia" value="${esc(v.kewarganegaraan || (k ? '' : 'Indonesia'))}"></div>
    <div><label>Agama</label><select id="wAgama">${agamaOptions(v.agama || '')}</select></div>
    <div><label>Pekerjaan</label><input id="wPekerjaan" placeholder="Pilih / ketik pekerjaan" list="dl-pekerjaan" value="${esc(v.pekerjaan || '')}"></div>
    <div><label>Pendidikan terakhir</label><input id="wPendidikan" placeholder="Pilih / ketik pendidikan" list="dl-pendidikan" value="${esc(v.pendidikan_terakhir || '')}"></div>
    <div><label>Minat dan bakat</label><input id="wMinatBakat" placeholder="cth: Otomotif / Menjahit" value="${esc(v.minat_bakat || '')}"></div>
    <div><label>Kategori <span class="req">*</span></label><select id="wKategori"><option ${v.kategori === 'Anak' ? '' : 'selected'}>Dewasa</option><option ${v.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select><p class="hint">Mengikuti umur otomatis bila tanggal lahir diisi.</p></div>
    <div><label>No HP klien</label><input id="wHp" type="tel" inputmode="tel" data-no-hp placeholder="08xxxxxxxxxx" value="${esc(v.no_hp || '')}"></div>
    <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="wResidivis" ${residivis ? 'checked' : ''}> Residivis (tanda R)</label><p class="hint">Dicentang bila klien pernah menjalani pidana sebelumnya.</p></div>
    <div class="full"><label>Riwayat medis / kesehatan</label><textarea id="wRiwayatMedis" rows="2" placeholder="cth: Asma, diabetes — obat rutin… (kosongkan bila tidak ada)">${esc(v.riwayat_medis || '')}</textarea></div>
  </div>
  <div class="section-label">Alamat</div>
  <div class="form-grid">
    <div><label>Kelurahan</label><select id="wKel" onchange="perbaruiWilayahOtomatis('wKel','wWilayahInfo')">${opt(REFS.kelurahan, v.kelurahan_id || '')}</select><p class="hint" id="wWilayahInfo">${esc(wilayahOtomatisTeks(wilayahDariKelurahan(v.kelurahan_id)))}</p></div>
    <div class="full"><label>Alamat jalan</label><input id="wAlamat" placeholder="Jl. … No. …, RT/RW" value="${esc(v.alamat || '')}"></div>
  </div>`;
}
function regWizStep1HTML() {
  const k = REGW.klien;
  if (k && REGW.modeUbah) {
    // v1.82 — mode Ubah Data: form terisi, simpan memperbarui klien
    // yang sama (nomor registrasi tetap, tanpa klien duplikat).
    return `<div class="ok"><b>Ubah Data Klien:</b> ${esc(k.nama)} (${esc(noRegTampil(k) || '-')}) • ${esc(k.kategori || '-')} • ${programLabel(k.jenis_program)} • Status: ${esc(k.status || '-')}</div>
    <p class="hint">Nomor registrasi tidak berubah. Perkara &amp; program diubah di tab Assign Layanan.</p>
    ${regWizKlienFormHTML(k)}
    <p><button class="primary" onclick="regWizSimpanUbahKlien(false)">Simpan Data Klien</button></p>`;
  }
  if (k) {
    return `<div class="ok"><b>Klien terikat pada registrasi ini:</b> ${esc(k.nama)} (${esc(noRegTampil(k) || '-')}) • ${esc(k.kategori || '-')} • ${programLabel(k.jenis_program)} • Status: ${esc(k.status || '-')}</div>
    <p class="hint">Satu klien satu nomor register.</p>
    <dl class="kv"><dt>Nama</dt><dd><b>${esc(k.nama)}</b></dd><dt>No registrasi</dt><dd>${esc(noRegTampil(k) || '-')}</dd><dt>Kategori</dt><dd>${esc(k.kategori || '-')}</dd><dt>Status</dt><dd>${esc(k.status || '-')}</dd><dt>NIK</dt><dd>${esc(k.nik || '-')}</dd><dt>Tempat, tgl lahir</dt><dd>${esc(k.tempat_lahir ? k.tempat_lahir + ', ' : '')}${fmtTgl(k.tgl_lahir)}</dd><dt>Alamat</dt><dd>${esc(k.alamat || '-')}</dd><dt>No HP</dt><dd>${esc(k.no_hp || '-')}</dd></dl>`;
  }
  if ((REGW.modeKlien || 'baru') === 'ada') {
    return `${regWizModeKlienHTML()}
    <p class="muted">Klien lama: layanan baru ditambahkan, nomor register tetap.</p>
    ${klienPickerHTML('wKlienAda', 'Klien yang sudah ada <span class="req">*</span>')}`;
  }
  return `${regWizModeKlienHTML()}
  <p class="muted">Penyerahan berkas diisi di Assign Layanan.</p>
  ${regWizKlienFormHTML(null)}
  <p class="hint">Perkara &amp; program diisi sekali di Assign Layanan.</p>
  <p class="hint">NIK sudah terdaftar: pakai klien lama.</p>`;
}
function regWizKlienPayload() {
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  const chk = id => { const el = document.getElementById(id); return el ? (el.checked ? 1 : 0) : 0; };
  // v1.68 — Data Klien hanya identitas + alamat: field perkara/
  // program tidak dikirim dari sini (satu tempat di Assign Layanan).
  return {
    nama: v('wNama').trim(), nik: v('wNik').trim() || null, tgl_lahir: v('wLahir') || null,
    jenis_kelamin: v('wJk') || 'L', kategori: v('wKategori') || 'Dewasa',
    tempat_lahir: v('wTempatLahir') || null, kewarganegaraan: v('wKewarganegaraan') || null,
    agama: v('wAgama') || null, pekerjaan: v('wPekerjaan') || null,
    pendidikan_terakhir: v('wPendidikan') || null, minat_bakat: v('wMinatBakat') || null,
    residivis: chk('wResidivis'), riwayat_medis: v('wRiwayatMedis') || null,
    provinsi_id: (wilayahDariKelurahan(v('wKel')) || {}).provinsi_id || null,
    kota_id: (wilayahDariKelurahan(v('wKel')) || {}).kota_id || null,
    kecamatan_id: (wilayahDariKelurahan(v('wKel')) || {}).kecamatan_id || null,
    kelurahan_id: v('wKel') || null,
    alamat: v('wAlamat') || null, no_hp: v('wHp') || null,
    jenis_penyerahan: REGW.jenisPenyerahan, lokasi_serah_terima: REGW.lokasiSerah,
    pk_id: null, asesmen_risiko: null, catatan: REGW.catatan || null, // v1.95 risiko hanya dari isian daftar Sidang TPP; klien baru Belum dinilai
  };
}
// v1.82 — simpan Data Klien mode Ubah Data: payload form wizard yang
// sama, tanpa field yang bukan identitas (PK/risiko/catatan/
 // penyerahan tidak ikut menimpa); server hanya menerima whitelist
// identitas dan nomor registrasi tidak pernah berubah.
async function regWizSimpanUbahKlien(lanjut) {
  if (!REGW.klienId) { toast('Klien registrasi ini belum terikat.', 'err'); return; }
  const b = regWizKlienPayload();
  delete b.pk_id; delete b.asesmen_risiko; delete b.catatan;
  delete b.jenis_penyerahan; delete b.lokasi_serah_terima;
  if (!b.nama) { toast('Nama lengkap wajib diisi.', 'err'); return; }
  try {
    const d = await api('/api/klien/' + REGW.klienId, { method: 'PUT', body: JSON.stringify(b) });
    REGW.klien = await api('/api/klien/' + REGW.klienId);
    REGW.penjamin = REGW.klien.penjamin || REGW.penjamin;
    REGW.layanan = REGW.klien.kedudukan || REGW.layanan;
    toast('Data klien diperbarui — nomor registrasi tetap ' + (noRegTampil(REGW.klien) || noRegTampil(d) || '-') + '.');
    if (lanjut) REGW.step = 1;
    refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
async function regWizNext1() {
  if (REGW.modeUbah) { await regWizSimpanUbahKlien(true); return; }
  if (REGW.klienId) { REGW.step = 1; refreshRegWizard(); return; }
  if ((REGW.modeKlien || 'baru') === 'ada') {
    const kid = pickedKlien('wKlienAda');
    if (!kid) { toast('Pilih klien yang sudah ada dulu (ketik nama/no registrasi, lalu klik saran).', 'err'); return; }
    try {
      await regWizPastikanRegistrasi();
      await api('/api/registrasi/' + REGW.regId, { method: 'PUT', body: JSON.stringify({ klien_id: Number(kid) }) });
      REGW.klien = await api('/api/klien/' + kid);
      REGW.klienId = REGW.klien.id;
      REGW.jenisPenyerahan = REGW.klien.jenis_penyerahan || REGW.jenisPenyerahan;
      REGW.lokasiSerah = REGW.klien.lokasi_serah_terima || REGW.lokasiSerah;
      await regWizLoadPenjamin();
      await regWizLoadKedudukan();
      toast('Klien lama dipakai: ' + REGW.klien.nama + ' (' + (noRegTampil(REGW.klien) || '-') + '). Lanjut ke Penjamin.');
      REGW.step = 1; refreshRegWizard();
    } catch (e) { toast(e.message, 'err'); }
    return;
  }
  const b = regWizKlienPayload();
  if (!b.nama) { toast('Nama lengkap wajib diisi.', 'err'); return; }
  try {
    // v1.54 — registrasi dibuat dulu, klien lahir + terikat dalam
    // satu transaksi server (idempoten per registrasi): gagal di
    // tengah tidak meninggalkan klien yatim, klik ulang tidak dobel.
    await regWizPastikanRegistrasi();
    const d = await api('/api/klien', { method: 'POST', body: JSON.stringify({ ...b, registrasi_id: REGW.regId }) });
    if (!d || !d.id) throw new Error('Server tidak mengembalikan id klien.');
    try { REGW.klien = await api('/api/klien/' + d.id); } catch (e) { REGW.klien = { id: d.id, nama: b.nama, kategori: b.kategori }; }
    REGW.klienId = d.id;
    await regWizLoadPenjamin();
    toast('Klien tersimpan dan terdaftar' + (noRegTampil(d) ? ' — Nomor Registrasi ' + noRegTampil(d) : '') + '.');
    REGW.step = 1; refreshRegWizard();
  } catch (e) {
    const dup = e.data && e.data.duplikat_klien;
    if (e.status === 409 && dup) {
      window._regWizDup = dup;
      openModal('NIK Sudah Terdaftar',
        `<p>NIK sudah terdaftar sebagai <b>${esc(dup.nama)}</b> (${esc(noRegTampil(dup))}, ${esc(dup.kategori)}).</p>
        <p class="muted">Satu orang = satu klien; assign layanan baru pada klien lama.</p>`,
        `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="regWizUseDupKlien()">Assign Layanan Baru pada klien ini</button>`);
      return;
    }
    toast(e.message, 'err');
  }
}
async function regWizUseDupKlien() {
  const dup = window._regWizDup;
  if (!dup) { closeModal(); return; }
  closeModal();
  try {
    const k = await api('/api/klien/' + dup.id);
    REGW.klienId = dup.id; REGW.klien = k; REGW.modeKlien = 'ada';
    await regWizPastikanRegistrasi();
    await api('/api/registrasi/' + REGW.regId, { method: 'PUT', body: JSON.stringify({ klien_id: dup.id }) });
    await regWizLoadPenjamin();
    await regWizLoadKedudukan();
    REGW.step = 1;
    toast('Klien lama dipakai: ' + dup.nama + '. Lanjut ke Penjamin.');
    refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
/* --- Langkah 2: Penjamin (pilih existing / baru, v1.48) --- */
function regWizPerluPenjamin() {
  // v1.68 — program diputuskan di Assign Layanan: penjamin wajib
  // mengikuti jenis layanan yang sudah dipilih (tab bebas), atau
  // program klien lama yang sudah terdaftar.
  const jenis = REGW.layananForm && REGW.layananForm.jenis;
  const program = (jenis && regWizProgramForJenis(jenis)) || (REGW.klien && REGW.klien.jenis_program);
  return ['PB', 'CB', 'CMB', 'ASIMILASI'].includes(program);
}
async function regWizLoadPenjamin() {
  if (!REGW.klienId) { REGW.penjamin = []; return; }
  try { const d = await api('/api/klien/' + REGW.klienId + '/penjamin'); REGW.penjamin = Array.isArray(d) ? d : []; }
  catch (e) { REGW.penjamin = []; }
}
function regWizStep2HTML() {
  const k = REGW.klien;
  if (!k) return `<div class="notice"><b>Klien belum dipilih.</b> Isian boleh disiapkan; simpan sesudah klien dipilih di tab Data Klien.</div>
  <div class="section-label">Penjamin baru</div>
  ${penjaminFormHTML('wPj')}
  <p><button class="primary" onclick="regWizAddPenjamin()">+ Simpan Penjamin</button>
  <button class="ghost" onclick="regWizGo(0)">Ke tab Data Klien →</button></p>`;
  const perlu = regWizPerluPenjamin();
  const list = REGW.penjamin || [];
  const adaAktif = list.some(p => (p.status || 'Aktif') === 'Aktif');
  return `<p class="muted">Klien: <b>${esc(k.nama)}</b> (${esc(noRegTampil(k) || '-')}) • Program: <b>${programLabel(k.jenis_program)}</b></p>
  ${perlu ? `<div class="notice"><b>Program integrasi wajib 1 penjamin aktif.</b></div>` : `<p class="hint">Tidak ada penjamin? Pakai tombol Lewati + alasan.</p>`}
  <div class="modal-tabs-wrap">
  ${modalTabsHTML([['tabPjAda', 'Penjamin Ada (' + list.length + ')'], ['tabPjBaru', 'Penjamin Baru']], list.length ? 'tabPjAda' : 'tabPjBaru')}
  <div class="modal-tab-panel${list.length ? '' : ' hidden'}" id="tabPjAda">
  ${list.length ? `${list.map(p => `<div class="list-row"><div class="grow"><b>${esc(p.nama || '-')}</b> <span class="badge ${p.status === 'Aktif' ? '' : 'slate'}">${p.status === 'Aktif' ? 'Aktif' : 'Tidak Aktif (riwayat)'}</span>
    <div class="meta">Hubungan: ${esc(p.hubungan || '-')} • No HP: ${esc(p.no_telp || '-')}</div>
    <div class="meta">Alamat: ${esc(p.alamat || '-')}${penjaminKelKec(p) ? ' • ' + esc(penjaminKelKec(p)) : ''}</div>
    <div class="meta">${[p.agama, p.pendidikan_terakhir, p.pekerjaan].filter(Boolean).map(esc).join(' • ') || '-'}${p.tempat_lahir || p.tgl_lahir ? ' • Lahir: ' + esc([p.tempat_lahir, p.tgl_lahir ? fmtTgl(p.tgl_lahir) : ''].filter(Boolean).join(', ')) : ''}${p.no_ktp ? ' • KTP ' + esc(p.no_ktp) : ''}</div></div>
    <span class="btn-row">${REGW.modeUbah ? `<button type="button" class="ghost sm" onclick="openUbahPenjaminModal(${REGW.klienId}, ${p.id})">Ubah</button>` : ''}${(p.status || 'Aktif') === 'Aktif' ? '<span class="badge">Dipakai</span>' : `<button type="button" class="primary sm" onclick="regWizPakaiPenjamin(${p.id})">Pakai penjamin ini</button>`}</span></div>`).join('')}
  <p class="hint">Penjamin lama terpilih jadi aktif; riwayat lain tetap tersimpan.</p>` : '<p class="muted small">Belum ada penjamin — daftarkan penjamin baru di bawah.</p>'}
  ${adaAktif ? '<div class="ok"><b>Penjamin aktif sudah ada</b> — lanjut Assign Layanan.</div>' : ''}
  </div>
  <div class="modal-tab-panel${list.length ? ' hidden' : ''}" id="tabPjBaru">
  ${penjaminFormHTML('wPj')}
  <p><button class="primary" onclick="regWizAddPenjamin()">+ Simpan Penjamin</button></p>
  </div>
  </div>
  ${!perlu ? `<p><button class="ghost" onclick="openRegWizSkipPenjaminModal()">Lewati (tidak ada penjamin)</button></p>` : ''}`;
}
async function regWizAddPenjamin() {
  if (!REGW.klienId) { toast('Pilih klien dulu di tab Data Klien — isian penjamin tidak hilang.', 'err'); return; }
  const body = penjaminFormBody('wPj');
  if (!body.nama) { toast('Nama penjamin wajib diisi.', 'err'); return; }
  try {
    await api('/api/klien/' + REGW.klienId + '/penjamin', { method: 'POST', body: JSON.stringify(body) });
    await regWizLoadPenjamin();
    toast('Penjamin ditambahkan.');
    refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
async function regWizPakaiPenjamin(pid) {
  try {
    await api('/api/klien/' + REGW.klienId + '/penjamin/' + pid, { method: 'PUT', body: JSON.stringify({ status: 'Aktif' }) });
    await regWizLoadPenjamin();
    toast('Penjamin existing dipakai untuk perkara ini.');
    refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
function openRegWizSkipPenjaminModal() {
  openModal('Lewati Penjamin',
    `<form id="regSkipPjForm" onsubmit="event.preventDefault(); regWizSkipPenjamin()">
      <label>Alasan tidak ada penjamin (tercatat) <span class="req">*</span></label>
      <textarea id="mRegSkipPjAlasan" rows="3" placeholder="cth: Klien tidak memiliki keluarga/penjamin di ${esc(INST.kota)}…" required></textarea>
      <p class="hint">Alasan ini tercatat di registrasi.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('regSkipPjForm').requestSubmit()">Lewati &amp; Lanjut</button>`);
}
async function regWizSkipPenjamin() {
  const alasan = ($('#mRegSkipPjAlasan') || {}).value ? $('#mRegSkipPjAlasan').value.trim() : '';
  if (!alasan) { toast('Alasan wajib diisi.', 'err'); return; }
  try {
    await regWizPastikanRegistrasi();
    await api('/api/registrasi/' + REGW.regId + '/tahap', { method: 'PUT', body: JSON.stringify({ tahap: 'PENJAMIN', penjamin_dilewati: 1, penjamin_dilewati_alasan: alasan }) });
    REGW.penjaminSkipped = true; REGW.penjaminSkippedAlasan = alasan;
    closeModal(); toast('Penjamin dilewati dengan alasan tercatat.');
    REGW.step = 2; refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
async function regWizNext2() {
  if (REGW.modeUbah) { REGW.step = 2; refreshRegWizard(); return; } // v1.82 tab bebas, tanpa gerbang penjamin wajib
  if (regWizPerluPenjamin() && !(REGW.penjamin || []).some(p => (p.status || 'Aktif') === 'Aktif') && !REGW.penjaminSkipped) { toast('Program integrasi wajib minimal 1 penjamin aktif. Pilih penjamin existing atau daftarkan penjamin baru dulu.', 'err'); return; }
  REGW.step = 2; refreshRegWizard(); // tahap PENJAMIN otomatis dari penjamin/lewati
}
/* --- Langkah 3: Assign Layanan (+ penyerahan berkas) --- */
// v1.34 — daftar layanan per tahap mengikuti Matriks Layanan
// Pemasyarakatan KUHP 2023 (cermin LAYANAN_PER_TAHAP server.js):
// Litmas Pasca-Ajudikasi kini tersedia di wizard (PB/CB/CMB/Asimilasi/
// CMK/Mutasi/Pembinaan Awal/Grasi/Perubahan Pidana/Pembinaan LPKA),
// Litmas Perawatan LPAS di Pra-Ajudikasi.
const LAYANAN_PER_TAHAP = {
  PRA_AJUDIKASI: ['Litmas Diversi', 'Litmas Peradilan Anak', 'Litmas Anak <12 thn', 'Litmas Perawatan LPAS', 'Pendampingan Kepolisian', 'Pendampingan Kejaksaan', 'Pendampingan Pengadilan', 'Pendampingan Diversi Kepolisian', 'Pendampingan Diversi Kejaksaan', 'Pendampingan Diversi Pengadilan', 'Pra-Penuntutan'],
  AJUDIKASI: ['Litmas Sidang/Pengadilan', 'Diversi Pengadilan'],
  PASCA_AJUDIKASI: ['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi', 'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal', 'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA', 'Pembimbingan PB', 'Pembimbingan CB', 'Pembimbingan CMB', 'Pembimbingan Asimilasi', 'Pidana Kerja Sosial', 'After Care'],
};
const LAYANAN_PROGRAM = {
  'Litmas Diversi': 'DIVERSI', 'Litmas Peradilan Anak': 'PERADILAN_ANAK', 'Litmas Anak <12 thn': 'ANAK_DI_BAWAH_12', 'Litmas Perawatan LPAS': 'PERAWATAN_LPAS',
  'Pendampingan Kepolisian': 'PENDAMPINGAN', 'Pendampingan Kejaksaan': 'PENDAMPINGAN', 'Pendampingan Pengadilan': 'PENDAMPINGAN',
  'Pendampingan Diversi Kepolisian': 'PENDAMPINGAN', 'Pendampingan Diversi Kejaksaan': 'PENDAMPINGAN', 'Pendampingan Diversi Pengadilan': 'PENDAMPINGAN',
  'Pra-Penuntutan': 'PRA_PENUNTUTAN', 'Diversi Pengadilan': 'DIVERSI_PENGADILAN',
  'Litmas PB': 'PB', 'Litmas CB': 'CB', 'Litmas CMB': 'CMB', 'Litmas Asimilasi': 'ASIMILASI', 'Litmas CMK': 'CMK',
  'Litmas Mutasi': 'MUTASI', 'Litmas Pembinaan Awal': 'PEMBINAAN_AWAL', 'Litmas Grasi': 'GRASI',
  'Litmas Perubahan Pidana': 'PERUBAHAN_PIDANA', 'Litmas Pembinaan LPKA': 'PEMBINAAN_LPKA',
  'Pembimbingan PB': 'PB', 'Pembimbingan CB': 'CB', 'Pembimbingan CMB': 'CMB', 'Pembimbingan Asimilasi': 'ASIMILASI',
  'Pidana Pengawasan': 'PENGAWASAN', 'Pidana Kerja Sosial': 'KERJA_SOSIAL', 'After Care': 'AFTER_CARE',
};
// v1.34 — Litmas spesifik: jenis Litmasnya ditentukan nama layanan,
// tidak perlu dipilih lagi (cermin LITMAS_SPESIFIK_V134 server.js).
const LITMAS_SPESIFIK = new Set(['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi', 'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal', 'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA', 'Litmas Perawatan LPAS', 'Litmas Diversi', 'Litmas Peradilan Anak', 'Litmas Anak <12 thn', 'Litmas Sidang/Pengadilan']);
// v1.53 — daftar layanan Litmas wizard dibaca dari referensi
// jenis_litmas (JENIS_LITMAS); daftar baku hanya fallback bila
// referensi kosong. Cermin daftarLayananPerTahap() server.
function layananPerTahapTersedia() {
  const kodeAda = new Set((JENIS_LITMAS || []).map(j => String(j.kode || '').toUpperCase()).filter(Boolean));
  if (!kodeAda.size) return LAYANAN_PER_TAHAP;
  const hasil = {};
  for (const [tahap, daftar] of Object.entries(LAYANAN_PER_TAHAP)) {
    hasil[tahap] = daftar.filter(nama => {
      if (!nama.startsWith('Litmas')) return true;
      if (nama === 'Litmas Sidang/Pengadilan') return kodeAda.has('SIDANG') || kodeAda.has('PERADILAN_DEWASA');
      const program = LAYANAN_PROGRAM[nama];
      return !program || kodeAda.has(program);
    });
  }
  return hasil;
}
function regWizDefaultTahap() {
  if (REGW.jenisMasuk === 'PERMINTAAN_LITMAS') return 'PRA_AJUDIKASI';
  if (REGW.jenisMasuk === 'SK_PB' || REGW.jenisMasuk === 'PENYERAHAN_PUTUSAN') return 'PASCA_AJUDIKASI';
  return 'PRA_AJUDIKASI';
}
function regWizProgramForJenis(jenis) {
  if (jenis === 'Litmas Sidang/Pengadilan') return (REGW.klien && REGW.klien.kategori === 'Anak') ? 'SIDANG' : 'PERADILAN_DEWASA';
  return LAYANAN_PROGRAM[jenis] || '';
}
function regWizProgramFieldHTML(jenis) {
  const f = REGW.layananForm;
  if (!jenis) return '<p class="hint">Pilih jenis layanan dulu.</p>';
  if (LITMAS_SPESIFIK.has(jenis)) {
    return `<p class="hint">Jenis Litmas: <b>${esc(jenis)}</b> — tenggat otomatis dari tanggal diterima.</p>`;
  }
  if (jenis.startsWith('Litmas')) {
    // v1.54 — tidak ada pilihan Jenis Litmas kedua yang bisa tidak
    // selaras: jenis Litmas diturunkan dari nama layanannya.
    return `<p class="hint">Jenis Litmas: <b>${esc(jenis)}</b> — tenggat otomatis dari tanggal diterima.</p>`;
  }
  const prog = LAYANAN_PROGRAM[jenis] || '';
  return `<p class="hint">Program yang dikirim: <b>${esc(programLabel(prog) || prog || '-')}</b></p>`;
}
async function regWizLoadKedudukan() {
  if (!REGW.klienId) return [];
  try { const k = await api('/api/klien/' + REGW.klienId); REGW.klien = k; REGW.layanan = k.kedudukan || []; return REGW.layanan; }
  catch (e) { return REGW.layanan || []; }
}
// v1.59 — Litmas berjalan klien ini (cermin gerbang server):
// status Masuk/Diproses dan bukan Litmas lalu yang dianggap selesai.
function litmasBerjalanKlienUI(k) {
  return ((k && k.litmas) || []).filter(l =>
    ['Masuk', 'Diproses'].includes(l.status)
    && (!l.dianggap_selesai || l.pk_id));
}
// v1.82 — tab Assign Layanan mode Ubah Data: penyerahan berkas bisa
// diubah + layanan yang sudah ter-assign diubah lewat Ubah Assign
// Layanan existing. TIDAK ada form assign baru/penunjukan PK di sini
// supaya mengubah data tidak membuat episode/tugas duplikat; tambah
// layanan baru tetap lewat Lanjutkan / Registrasi Baru.
function regWizStep3UbahHTML() {
  const k = REGW.klien || { nama: '(klien belum dipilih)', kategori: 'Dewasa' };
  const layanan = REGW.layanan || [];
  return `${regWizPenerimaanHTML()}
  <p><button class="primary" onclick="regWizSimpanUbahPenyerahan()">Simpan Penyerahan Berkas</button></p>
  <div class="section-label">2. Layanan yang Di-assign</div>
  <p class="muted">Klien: <b>${esc(k.nama)}</b> (${esc(noRegTampil(k) || '-')}) • Kategori: <b>${esc(k.kategori || '-')}</b></p>
  ${layanan.length ? layanan.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.jenis || '-')}</b> — ${esc(programLabel(x.program))}<div class="meta">${esc(TAHAP_LABEL[x.tahap] || x.tahap || '')} • ${fmtTgl(x.tgl_mulai)} s.d. ${fmtTgl(x.tgl_akhir)} • PK: ${esc(x.pk_nama || '-')}</div></div><span class="badge ${labelStatusKedudukan(k, x) === 'Aktif' ? '' : 'slate'}">${esc(labelStatusKedudukan(k, x))}</span>${bisaUbahAssignLayanan() && x.status === 'Aktif' && !x.legacy_json && !x.no_register_lama ? `<button class="ghost sm" onclick="openUbahAssignModal(${k.id}, ${x.id})">Ubah Assign Layanan</button>` : ''}</div>`).join('')
    : '<p class="muted small">Belum ada layanan yang di-assign pada klien ini.</p>'}
  <p class="hint">Ubah Assign Layanan hanya selama alur belum berjalan (PK belum ditunjuk/surat belum terbit) — sesudah itu riwayat tidak diutak-atik. Tambah layanan baru lewat Lanjutkan pada list Registrasi, bukan dari Ubah Data.</p>`;
}
async function regWizSimpanUbahPenyerahan() {
  try {
    await regWizSimpanPenerimaan(); // jalur existing PUT registrasi
    toast('Penyerahan berkas diperbarui.');
    refreshRegWizard();
  } catch (e) { toast(e.message, 'err'); }
}
function regWizSelesaiUbah() { REGW = null; show('registrasi'); }
function regWizStep3HTML() {
  if (REGW.modeUbah) return regWizStep3UbahHTML(); // v1.82
  const k = REGW.klien || { nama: '(klien belum dipilih)', kategori: 'Dewasa', litmas: [] };
  const belumKlien = !REGW.klien;
  const f = REGW.layananForm;
  const tahap = f.tahap || regWizDefaultTahap();
  const jenisList = layananPerTahapTersedia()[tahap] || [];
  const jenis = f.jenis || jenisList[0] || '';
  const lt = REGW.layananTerakhir;
  const layananAktif = REGW.layanan || [];
  const litmasJalan = litmasBerjalanKlienUI(k)
    .filter(l => !(lt && Number(lt.litmas_id) === Number(l.id) && lt.jenis_layanan === jenis));
  const litmasTerhalang = jenis.startsWith('Litmas') && litmasJalan.length > 0;
  // v1.68 — prefill field perkara Assign dari data klien lama (sekali
  // per klien; isian petugas sesudahnya tidak ditimpa render ulang).
  if (REGW.klien && f.perkaraKlienId !== REGW.klienId) {
    f.perkaraKlienId = REGW.klienId;
    f.perkara = perkaraDariKlien(REGW.klien);
    const kedTerakhir = [...(REGW.layanan || REGW.klien.kedudukan || [])].reverse()
      .find(x => x.tgl_mulai_ditahan || x.tgl_sepertiga || x.tgl_setengah || x.tgl_duapertiga || x.tgl_ekspirasi);
    if (kedTerakhir) {
      f.tglDitahan = f.tglDitahan || kedTerakhir.tgl_mulai_ditahan || '';
      f.tglSepertiga = f.tglSepertiga || kedTerakhir.tgl_sepertiga || '';
      f.tglSetengah = f.tglSetengah || kedTerakhir.tgl_setengah || '';
      f.tglDuapertiga = f.tglDuapertiga || kedTerakhir.tgl_duapertiga || '';
      f.tglEkspirasi = f.tglEkspirasi || kedTerakhir.tgl_ekspirasi || '';
    }
    if (!f.tglEkspirasi && REGW.klien.tgl_akhir) f.tglEkspirasi = String(REGW.klien.tgl_akhir).slice(0, 10);
  }
  const programJenis = regWizProgramForJenis(jenis);
  return `${belumKlien ? '<div class="notice"><b>Klien belum dipilih.</b> Tab ini boleh dibuka dan isian layanan boleh disiapkan, tetapi Assign Layanan hanya bisa disimpan sesudah klien dipilih/terdaftar di tab Data Klien dan dokumen usulan dilampirkan.</div>' : ''}${regWizPenerimaanHTML()}
  <div class="section-label">2. Assign Layanan</div>
  <p class="muted">Klien: <b>${esc(k.nama)}</b> • Kategori: <b>${esc(k.kategori)}</b> • Jenis penyerahan: <b>${esc(JENIS_PENYERAHAN_LABEL[REGW.jenisPenyerahan] || REGW.jenisPenyerahan || '-')}</b></p>
  ${lt ? `<div class="ok"><b>Layanan terakhir berhasil di-assign:</b> ${esc(lt.jenis_layanan)} — ${esc(programLabel(lt.program))}${lt.kedudukan_id ? ` • Kedudukan #${lt.kedudukan_id}` : ''}${lt.litmas_id ? ` • Litmas #${lt.litmas_id}${lt.deadline ? ' — tenggat ' + fmtTgl(lt.deadline) : ''}` : ''}${lt.jadwal_id ? ` • Jadwal pengenalan #${lt.jadwal_id}` : ''}<br><button class="ghost sm" style="margin-top:8px" onclick="regWizResetLayananForm()">+ Tambah layanan lain</button></div>` : ''}
  <div class="form-grid">
    <div><label>Tahap <span class="req">*</span></label><select id="wLayananTahap" onchange="REGW.layananForm.tahap=this.value; REGW.layananForm.jenis=''; REGW.layananForm.program=''; REGW.layananForm.jenisLitmas=''; refreshRegWizard()">${Object.entries(TAHAP_LABEL).map(([v, l]) => `<option value="${v}" ${tahap === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div><label>Jenis layanan <span class="req">*</span></label><select id="wLayananJenis" onchange="REGW.layananForm.jenis=this.value; REGW.layananForm.program=''; REGW.layananForm.jenisLitmas=''; refreshRegWizard()">${jenisList.map(j => `<option ${jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></div>
  </div>
  <div id="wLayananProgramWrap">${regWizProgramFieldHTML(jenis)}</div>
  <div class="form-grid">
    <div><label>Tanggal mulai layanan / pembimbingan <span class="req">*</span></label><input id="wLayananMulai" type="date" value="${esc(f.tglMulai || todayISO(0))}" onchange="REGW.layananForm.tglMulai=this.value"></div>
    <div><p class="hint" style="margin:0">Penunjukan PK di bagian bawah langkah ini.</p></div>
    <div><label>Nomor register Litmas <span class="muted">(otomatis)</span></label><input id="wLayananNoPermintaan" placeholder="Kosongkan — terisi otomatis" value="${esc(f.noPermintaan || '')}" oninput="REGW.layananForm.noPermintaan=this.value"></div>
    <div><label>Nomor surat permintaan</label><input id="wLayananNoSuratPermintaan" placeholder="Nomor surat pemohon" value="${esc(f.noSuratPermintaan || '')}" oninput="REGW.layananForm.noSuratPermintaan=this.value"></div>
    <div><label>Tanggal surat permintaan</label><input id="wLayananTglSuratPermintaan" type="date" value="${esc(f.tglSuratPermintaan || '')}" onchange="REGW.layananForm.tglSuratPermintaan=this.value"></div>
    <div><label>Nomor surat pelimpahan</label><input id="wLayananNoSuratPelimpahan" placeholder="Bila pelimpahan antar-Bapas" value="${esc(f.noSuratPelimpahan || '')}" oninput="REGW.layananForm.noSuratPelimpahan=this.value"></div>
    <div><label>Tanggal surat pelimpahan</label><input id="wLayananTglSuratPelimpahan" type="date" value="${esc(f.tglSuratPelimpahan || '')}" onchange="REGW.layananForm.tglSuratPelimpahan=this.value"></div>
    ${programJenis === 'KERJA_SOSIAL' ? `<div><label>Total jam kerja sosial (8–240) <span class="req">*</span></label><input id="wLayananJam" type="number" min="8" max="240" placeholder="cth: 120" value="${esc(f.jam || '')}" oninput="REGW.layananForm.jam=this.value"></div><div><label>Mitra kerja sosial</label><select id="wLayananMitra" onchange="REGW.layananForm.mitraId=this.value">${opt(REFS.mitra, f.mitraId || '')}</select></div>` : ''}
    ${programJenis === 'PENGAWASAN' ? `<div><label>Jenis pengawasan <span class="req">*</span></label><select id="wLayananJenisPengawasan" onchange="REGW.layananForm.jenisPengawasan=this.value">${['Berkala', 'Insidentil', 'Berbasis Risiko', 'Terpadu'].map(j => `<option ${f.jenisPengawasan === j ? 'selected' : ''}>${j}</option>`).join('')}</select></div><div><label>Masa pengawasan (bulan, maks 36)</label><input id="wLayananMasaPengawasan" type="number" min="1" max="36" placeholder="cth: 24" value="${esc((f.perkara || {}).masa_pengawasan_bulan || '')}" oninput="REGW.layananForm.perkara=REGW.layananForm.perkara||{}; REGW.layananForm.perkara.masa_pengawasan_bulan=this.value"></div>` : ''}
    ${programJenis === 'AFTER_CARE' ? `<div><label>No. SK Kepala Bapas <span class="req">*</span></label><input id="wLayananSkAfterCare" placeholder="cth: SK-002/2027" value="${esc(f.skAfterCare || '')}" oninput="REGW.layananForm.skAfterCare=this.value"></div><div><label>Tanggal akhir After Care (maks 6 bulan) <span class="req">*</span></label><input id="wLayananAkhirAfterCare" type="date" value="${esc(f.akhirAfterCare || '')}" onchange="REGW.layananForm.akhirAfterCare=this.value"></div>` : ''}
  </div>
  ${layananAktif.length ? `<div class="section-label">Layanan yang Di-assign</div>${layananAktif.map(x => `<div class="list-row"><div class="grow"><b>${esc(x.jenis || '-')}</b> — ${esc(programLabel(x.program))}<div class="meta">${esc(TAHAP_LABEL[x.tahap] || x.tahap || '')} • ${fmtTgl(x.tgl_mulai)} s.d. ${fmtTgl(x.tgl_akhir)} • PK: ${esc(x.pk_nama || '-')}</div></div><span class="badge ${labelStatusKedudukan(k, x) === 'Aktif' ? '' : 'slate'}">${esc(labelStatusKedudukan(k, x))}</span>${bisaUbahAssignLayanan() && x.status === 'Aktif' && !x.legacy_json && !x.no_register_lama ? `<button class="ghost sm" onclick="openUbahAssignModal(${k.id}, ${x.id})">Ubah Assign Layanan</button>` : ''}</div>`).join('')}<p class="hint">Satu layanan aktif per tahap. Salah assign: Ubah Assign Layanan (sebelum PK ditunjuk).</p>` : ''}
  ${litmasJalan.length ? `<p class="notice"><b>Litmas belum selesai:</b> ${esc(litmasJalan[0].no_permintaan || ('Litmas #' + litmasJalan[0].id))} masih berjalan — selesaikan Litmas berjalan itu dulu sebelum assign layanan Litmas baru untuk klien ini. Layanan lain seperti Pendampingan atau Pembimbingan tetap bisa di-assign.</p>` : ''}
  <div class="section-label">Perkara &amp; Program</div>
  <p class="muted">Jenis program: <b>${esc(programLabel(programJenis) || programJenis || '-')}</b> <span class="muted">(otomatis dari jenis layanan)</span></p>
  ${perkaraLayananHTML('wLayanan', f.perkara || {}, 'wizard')}
  <div class="form-grid" style="margin-top:8px">
    <div><label>Mulai Ditahan</label><input id="wLayananTglDitahan" type="date" value="${esc(f.tglDitahan || '')}" onchange="REGW.layananForm.tglDitahan=this.value"></div>
    <div><label>1/3 Masa Pidana</label><input id="wLayananTglSepertiga" type="date" value="${esc(f.tglSepertiga || '')}" onchange="REGW.layananForm.tglSepertiga=this.value"></div>
    <div><label>1/2 Masa Pidana</label><input id="wLayananTglSetengah" type="date" value="${esc(f.tglSetengah || '')}" onchange="REGW.layananForm.tglSetengah=this.value"></div>
    <div><label>2/3 Masa Pidana (manual dari surat Lapas)</label><input id="wLayananTglDuapertiga" type="date" value="${esc(f.tglDuapertiga || '')}" onchange="REGW.layananForm.tglDuapertiga=this.value"></div>
    <div><label>Ekspirasi (tanggal akhir) ${(/Pembimbingan|Pengawasan/.test(jenis)) ? '<span class="req">*</span>' : ''}</label><input id="wLayananTglEkspirasi" type="date" value="${esc(f.tglEkspirasi || '')}" onchange="REGW.layananForm.tglEkspirasi=this.value"></div>
  </div>
  <div class="section-label">4. Dokumen Usulan</div>
  <div class="form-grid"><div class="full"><label>Dokumen usulan <span class="req">*</span> <span class="muted">(PDF/JPG/PNG, maks 10 MB)</span></label>
  <input id="wDokumenUsulan" type="file" accept=".pdf,.jpg,.jpeg,.png" onchange="REGW.dokumenUsulanFile=this.files[0]||null; REGW.dokumenUsulanId=null">
  <p class="hint" style="margin:4px 0 0">${REGW.dokumenUsulanId ? 'Sudah terlampir (tab Dokumen Profil 360).' : 'Wajib saat Assign Layanan; tersimpan di tab Dokumen Profil 360 dan tertaut episode layanan ini.'}</p></div></div>
  <div class="section-label">5. Penunjukan PK</div>
  ${regWizPenunjukanHTML(jenis)}
  <p><button class="primary" ${litmasTerhalang ? 'disabled title="Selesaikan Litmas berjalan dulu"' : ''} onclick="regWizAssignLayanan(true)">✓ Assign Layanan + Penunjukan PK &amp; Selesaikan</button>
  <button class="ghost" ${litmasTerhalang ? 'disabled title="Selesaikan Litmas berjalan dulu"' : ''} onclick="regWizAssignLayanan(false)">Assign saja (tambah layanan lain)</button></p>`;
}
function regWizResetLayananForm() {
  REGW.dokumenUsulanId = null; REGW.dokumenUsulanFile = null; // assign baru = dokumen usulan baru
  REGW.layananForm = { tahap: REGW.layananForm.tahap || regWizDefaultTahap(), jenis: '', program: '', jenisLitmas: '', tglMulai: todayISO(0), noPermintaan: '', jam: '' }; // perkara prefill ulang dari klien (data tersimpan)
  refreshRegWizard();
}
async function regWizAssignLayanan(selesaikan) {
  // v1.68 — assign + penunjukan PK satu langkah: PK wajib dipilih
  // sebelum assign bila langsung diselesaikan, supaya sprint/WA
  // terpicu satu kali dari penunjukan yang sama (v1.50).
  if (selesaikan && !((document.getElementById('wTugasPk') || {}).value || REGW.pkId)) {
    toast('Pilih PK untuk Penunjukan PK dulu.', 'err'); return;
  }
  const f = REGW.layananForm;
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  const tahap = f.tahap || regWizDefaultTahap();
  const jenis = f.jenis || (layananPerTahapTersedia()[tahap] || [])[0] || '';
  if (!REGW.klienId) { toast('Pilih atau daftarkan klien dulu di tab Data Klien — Assign Layanan hanya bisa disimpan untuk klien yang sudah dipilih/terdaftar. Isian layanan tidak hilang.', 'err'); return; }
  if (!jenis) { toast('Pilih jenis layanan dulu.', 'err'); return; }
  // v1.59 — gerbang UI Litmas berjalan (server tetap penentu).
  if (jenis.startsWith('Litmas')) {
    const ltSama = REGW.layananTerakhir;
    const jalan = litmasBerjalanKlienUI(REGW.klien)
      .filter(l => !(ltSama && Number(ltSama.litmas_id) === Number(l.id) && ltSama.jenis_layanan === jenis));
    if (jalan.length) {
      toast('Klien ini masih punya Litmas yang belum selesai (' + (jalan[0].no_permintaan || ('Litmas #' + jalan[0].id)) + ') — selesaikan Litmas berjalan itu dulu sebelum assign layanan Litmas baru.', 'err');
      return;
    }
  }
  let program = '', jenisLitmas = null;
  if (jenis.startsWith('Litmas')) { program = regWizProgramForJenis(jenis); jenisLitmas = program; }
  else program = regWizProgramForJenis(jenis);
  regWizReadStep0(); // Pemohon satu-satunya dari Penyerahan Berkas
  const body = { registrasi_id: REGW.regId || null, tahap, jenis_layanan: jenis, program, tgl_mulai: v('wLayananMulai') || null, no_permintaan: v('wLayananNoPermintaan') || null, pemohon: REGW.pemohon || null, tgl_diterima: REGW.tglDiterima || null, no_surat_masuk: REGW.noSuratMasuk || null, tgl_surat_masuk: REGW.tglSuratMasuk || null, asal_permintaan: REGW.pemohon || null, no_surat_permintaan: v('wLayananNoSuratPermintaan') || null, tgl_permintaan: v('wLayananTglSuratPermintaan') || null, no_surat_pelimpahan: v('wLayananNoSuratPelimpahan') || null, tgl_surat_pelimpahan: v('wLayananTglSuratPelimpahan') || null, tgl_mulai_ditahan: v('wLayananTglDitahan') || null, tgl_sepertiga: v('wLayananTglSepertiga') || null, tgl_setengah: v('wLayananTglSetengah') || null, tgl_duapertiga: v('wLayananTglDuapertiga') || null, tgl_ekspirasi: v('wLayananTglEkspirasi') || null,
    ...perkaraLayananBody('wLayanan', f.perkara || {}) };
  if (program === 'KERJA_SOSIAL' && v('wLayananMitra')) body.mitra_id = v('wLayananMitra');
  if (program === 'PENGAWASAN' && v('wLayananMasaPengawasan')) body.masa_pengawasan_bulan = Number(v('wLayananMasaPengawasan'));
  if (jenisLitmas) body.jenis_litmas = jenisLitmas;
  const jam = v('wLayananJam'); if (jam) body.total_jam_kerja_sosial = Number(jam);
  if (program === 'PENGAWASAN') body.jenis_pengawasan = v('wLayananJenisPengawasan') || f.jenisPengawasan || 'Berkala';
  if (program === 'AFTER_CARE') {
    body.no_sk_kepala = v('wLayananSkAfterCare') || f.skAfterCare || null;
    body.tgl_akhir_after_care = v('wLayananAkhirAfterCare') || f.akhirAfterCare || null;
    if (!body.no_sk_kepala || !body.tgl_akhir_after_care) { toast('After Care wajib No. SK Kepala Bapas dan tanggal akhir (maks 6 bulan).', 'err'); return; }
  }
  if (program === 'KERJA_SOSIAL' && (!body.total_jam_kerja_sosial || body.total_jam_kerja_sosial < 8 || body.total_jam_kerja_sosial > 240)) { toast('Pidana Kerja Sosial: total jam 8–240 jam (KUHP Pasal 85).', 'err'); return; }
  const berkasUsulan = (document.getElementById('wDokumenUsulan') || {}).files?.[0] || REGW.dokumenUsulanFile || null;
  if (!berkasUsulan && !REGW.dokumenUsulanId) { toast('Dokumen usulan wajib dilampirkan saat Assign Layanan — pilih berkas usulan dulu.', 'err'); return; }
  if (berkasUsulan && !/\.(pdf|jpe?g|png)$/i.test(berkasUsulan.name)) { toast('Dokumen usulan harus PDF/JPG/PNG.', 'err'); return; }
  if (berkasUsulan && berkasUsulan.size > 10 * 1024 * 1024) { toast('Dokumen usulan maks 10 MB.', 'err'); return; }
  const aktifSama = (REGW.layanan || []).some(x => x.tahap === tahap && (x.status === 'Aktif' || !x.status));
  const doAssign = async () => {
    try {
      await regWizSimpanPenerimaan(); // penerimaan/verifikasi tersimpan pas di Assign Layanan
      body.registrasi_id = REGW.regId || null;
      // v1.68 — dokumen usulan wajib: unggah satu pintu dulu, lalu
      // assign menautkannya ke episode. Gagal assign tidak mengunggah
      // ulang (id disimpan untuk percobaan berikutnya).
      if (!REGW.dokumenUsulanId) {
        const fd = new FormData(); fd.append('file', berkasUsulan);
        const up = await fetch('/api/klien/' + REGW.klienId + '/dokumen-usulan', { method: 'POST', body: fd, credentials: 'same-origin' });
        const upJson = await up.json().catch(() => ({}));
        if (!up.ok) throw new Error(upJson.error || 'Gagal mengunggah dokumen usulan.');
        REGW.dokumenUsulanId = upJson.id;
      }
      body.dokumen_usulan_id = REGW.dokumenUsulanId;
      const d = await api('/api/klien/' + REGW.klienId + '/layanan', { method: 'POST', body: JSON.stringify(body) });
      let deadline = null;
      if (d.litmas_id) { try { const l = await api('/api/litmas/' + d.litmas_id); deadline = l.deadline || null; } catch (e) {} }
      REGW.layananTerakhir = { jenis_layanan: jenis, program, tahap, kedudukan_id: d.kedudukan_id || null, litmas_id: d.litmas_id || null, jadwal_id: d.jadwal_id || null, deadline };
      await regWizLoadKedudukan();
      if (selesaikan) { await regWizFinish(); return; }
      toast('Penerimaan tersimpan dan layanan berhasil di-assign.');
      refreshRegWizard();
    } catch (e) { toast(e.message, 'err'); }
  };
  if (aktifSama) confirmModal('Tahap sudah punya layanan aktif', 'Tahap ' + TAHAP_LABEL[tahap] + ' sudah memiliki layanan aktif untuk klien ini. Assign layanan baru akan menambah kedudukan pada tahap yang sama. Lanjutkan?', 'Tetap Assign', doAssign);
  else doAssign();
}
/* --- Penunjukan PK di langkah Assign Layanan (v1.68) --- */
function regWizPkOptions() {
  const kat = REGW.klien && REGW.klien.kategori;
  const seksi = kat === 'Anak' ? 'BKA' : kat === 'Dewasa' ? 'BKD' : '';
  let list = PKLIST;
  if (seksi) { const f = PKLIST.filter(p => p.seksi === seksi); if (f.length) list = f; }
  return `<option value="">— Pilih PK —</option>` + list.map(p => `<option value="${p.id}" ${String(REGW.pkId) === String(p.id) ? 'selected' : ''}>${esc(p.nama)} (${esc(seksiLabel(p.seksi))})</option>`).join('');
}
function regWizJenisTugasOtomatis() {
  const lt = REGW.layananTerakhir;
  if (!lt) return 'Tindaklanjuti registrasi klien';
  const j = lt.jenis_layanan || '';
  if (j.startsWith('Litmas')) return 'Laksanakan ' + j;
  if (j.startsWith('Pembimbingan')) return 'Mulai ' + j;
  if (j.startsWith('Pendampingan')) return 'Lakukan ' + j;
  if (j === 'Pidana Pengawasan') return 'Lakukan Pengawasan';
  if (j === 'Pidana Kerja Sosial') return 'Laksanakan Pidana Kerja Sosial';
  if (j === 'After Care') return 'Lakukan After Care';
  if (j === 'Pra-Penuntutan') return 'Lakukan Pra-Penuntutan';
  if (j === 'Diversi Pengadilan') return 'Laksanakan Diversi Pengadilan';
  return 'Tindaklanjuti ' + j;
}
function regWizDeskripsiOtomatis() {
  const lt = REGW.layananTerakhir, k = REGW.klien;
  if (!lt || !k) return '';
  // v1.42 — tanpa nama klien + nomor registrasi: keduanya sudah tampil
  // pada baris tugas (menu Tugas Saya / Profil Klien 360).
  return `${lt.jenis_layanan}${lt.program ? ' — ' + programLabel(lt.program) : ''}${lt.deadline ? '. Tenggat Litmas ' + fmtTgl(lt.deadline) : ''}.`;
}
// v1.42 — bersihkan awalan deskripsi tugas lama yang mengulang nama
// klien + nomor register ("Tugas untuk <nama> (<nomor>): ...") khusus
// tampilan Tugas Saya; data tersimpan tidak diubah.
function deskripsiTugasBersih(t) {
  let d = String((t && t.deskripsi) || '').trim();
  if (!d) return '';
  const nama = String((t && t.klien_nama) || '').trim();
  const nomor = noRegTampil(t || {});
  const awalan = [];
  if (nama && nomor) awalan.push(`Tugas untuk ${nama} (${nomor}): `);
  if (nama) awalan.push(`Tugas untuk ${nama}: `);
  for (const a of awalan) if (d.startsWith(a)) return d.slice(a.length).trim();
  const m = d.match(/^Tugas untuk .+? \([^)]*\):\s*/);
  if (m) return d.slice(m[0].length).trim();
  return d;
}
function regWizPenunjukanHTML(jenisTerpilih) {
  const k = REGW.klien || { kategori: 'Dewasa' }; // tab Layanan boleh dibuka sebelum klien dipilih
  const lt = REGW.layananTerakhir;
  const jt = REGW.jenisTugas || (lt ? regWizJenisTugasOtomatis() : (jenisTerpilih ? 'Tindaklanjuti ' + jenisTerpilih : ''));
  const ds = REGW.deskripsiTugas || regWizDeskripsiOtomatis();
  const dl = REGW.deadlineTugas || (lt && lt.deadline) || tambahHariKerja(todayISO(0), 7);
  return `<p class="muted">Kategori: <b>${esc(k.kategori)}</b> — PK seksi ${k.kategori === 'Anak' ? 'Anak' : 'Dewasa'}.</p>
  <div class="form-grid">
    <div class="full"><label>PK — Penunjukan PK <span class="req">*</span></label><select id="wTugasPk" onchange="REGW.pkId=this.value">${regWizPkOptions()}</select></div>
    <div class="full"><label>Jenis tugas <span class="req">*</span></label><input id="wTugasJenis" value="${esc(jt)}" oninput="REGW.jenisTugas=this.value"></div>
    <div class="full"><label>Deskripsi tugas</label><textarea id="wTugasDeskripsi" rows="3" oninput="REGW.deskripsiTugas=this.value">${esc(ds)}</textarea></div>
    <div><label>Tenggat tugas</label><input id="wTugasTenggat" type="date" value="${esc(dl)}" ${lt && lt.deadline ? 'disabled' : ''} onchange="REGW.deadlineTugas=this.value"></div>
  </div>
  <p class="hint">${lt && lt.deadline ? 'Tenggat tugas mengikuti tenggat Litmas terkait.' : 'Tenggat tugas: +7 hari kerja dari hari ini (bila layanan Litmas, mengikuti tenggat Litmas).'} Membuat tugas + draft sprint + 1 WhatsApp ke PK itu.</p>`;
}
async function regWizFinish() {
  const pkId = (document.getElementById('wTugasPk') || {}).value || REGW.pkId;
  const jenisTugas = (document.getElementById('wTugasJenis') || {}).value ? document.getElementById('wTugasJenis').value.trim() : '';
  const deskripsi = (document.getElementById('wTugasDeskripsi') || {}).value ? document.getElementById('wTugasDeskripsi').value.trim() : '';
  const deadline = (document.getElementById('wTugasTenggat') || {}).value || null;
  if (!pkId) { toast('Pilih PK untuk Penunjukan PK dulu.', 'err'); return; }
  if (!jenisTugas) { toast('Jenis tugas wajib diisi.', 'err'); return; }
  if (!REGW.layananTerakhir) { toast('Assign layanan dulu — tombol Assign Layanan + Penunjukan PK di langkah ini.', 'err'); return; }
  const lt = REGW.layananTerakhir || {};
  const body = { pk_id: Number(pkId), klien_id: REGW.klienId, registrasi_id: REGW.regId, kedudukan_id: lt.kedudukan_id || null, litmas_id: lt.litmas_id || null, jenis_tugas: jenisTugas, deskripsi: deskripsi || null, deadline };
  try {
    // v1.54 — Penunjukan PK + Registrasi Selesai satu transaksi
    // idempoten di server.
    await api('/api/registrasi/' + REGW.regId + '/selesaikan-wizard', { method: 'POST', body: JSON.stringify({ penunjukan: body }) });
    toast('Penunjukan PK tercatat. Registrasi selesai.');
    REGW = null;
    show('registrasi');
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Tugas Saya (PK) ---------- */
const TGS = { status: '' };
let TGS_ROWS = [];
async function renderTugasSaya(v) {
  // v1.65 — khusus PK (pejabat lewat Tugas PK); pengaman bila
  // dipanggil langsung di luar router show().
  if (!bisaTugasSaya()) {
    v.innerHTML = `<div class="card anim-in-1"><div class="card-head"><h2>Tugas Saya</h2></div><p class="muted" style="margin:0">Menu Tugas Saya khusus PK. Tugas PK bisa dilihat lewat menu Tugas PK.</p><p style="margin:12px 0 0"><button class="primary sm" onclick="show('tugas-pk')">Lihat Tugas PK →</button></p></div>`;
    return;
  }
  let rows = [];
  try { rows = pagedRows(await api('/api/tugas')).rows; }
  catch (e) { v.innerHTML = `<div class="alert">Gagal memuat tugas: ${esc(e.message)}</div><p class="muted small">Coba muat ulang; bila tetap gagal, hubungi Admin TU.</p>`; return; }
  TGS_ROWS = rows;
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Tugas Saya</h2><p class="muted" style="margin:0">Tugas dari Penunjukan PK oleh Bagian Registrasi dan Admin TU. Selesaikan sesuai tenggat.</p></div></div>
    <div class="toolbar toolbar-tugas-saya">
      <select onchange="TGS.status=this.value; renderTugasSayaTable()"><option value="">Semua status</option>${[['BARU', 'Tugas Baru'], ['DIPROSES', 'Tugas Diproses'], ['SELESAI', 'Tugas Selesai']].map(([val, lab]) => `<option value="${val}" ${TGS.status === val ? 'selected' : ''}>${lab}</option>`).join('')}</select>
      <span class="chip">${rows.filter(t => t.status === 'BARU').length} baru • ${rows.filter(t => t.status === 'DIPROSES').length} diproses</span>
    </div>
    <div id="tugasSayaList"></div>
    <p class="hint" style="margin-top:12px">Mulai → unggah bukti → draft + Anev → Layak → Sidang TPP → kirim + upload laporan final Srikandi (baru Selesai). Kolom Status/Tahap menampilkan langkah berikutnya; checklist rinci di tombol Detail.</p>
  </div>`;
  renderTugasSayaTable();
}
// v1.66 — label surat tugas Srikandi hasil baca barcode/teks surat
// (deskripsi + tanggal) yang tersimpan di dokumen.keterangan_baca.
function labelSuratDokumenHTML(d) {
  let baca = null;
  try { baca = typeof d.keterangan_baca === 'string' ? JSON.parse(d.keterangan_baca) : d.keterangan_baca; } catch (e) { baca = null; }
  if (!baca || !baca.label_surat) return '';
  return `<div class="meta">Label surat: <b>${esc(baca.label_surat)}</b>${baca.barcode_qr_terbaca ? ' • barcode QR terbaca' : ''}</div>`;
}
// v1.66 — checklist langkah alur tugas Litmas (turunan server).
function checklistTugasHTML(t) {
  const pel = t.pelaksanaan;
  if (!pel || !pel.alur_baru) return '';
  return `<div class="langkah-tugas">
    <div class="meta"><b>${esc(pel.label)}</b>${pel.rencana_tanggal_pelaksanaan ? ' • Rencana pelaksanaan ' + fmtTgl(pel.rencana_tanggal_pelaksanaan) : ''}${pel.pemeriksa ? ' • Pemeriksa Anev ' + esc(pel.pemeriksa.nama) : ''}</div>
    ${pel.aksi_berikutnya ? `<div class="meta"><b>Langkah berikutnya:</b> ${esc(pel.aksi_berikutnya.label)} — ${esc(pel.aksi_berikutnya.penjelasan || '')}</div>` : ''}
    <ol class="checklist-langkah">${(pel.checklist || []).map(c =>
      `<li class="${c.selesai ? 'selesai' : ''}"><span class="checklist-tanda">${c.selesai ? '✓' : '○'}</span> ${esc(c.label)}${c.keterangan ? `<span class="muted small"> — ${esc(c.keterangan)}</span>` : ''}${c.unduh_url ? ` ${tombolPreviewHTML(c.unduh_url, '⬇ Unduh', c.label || 'Bukti Pelaksanaan', 'ghost sm')}` : ''}</li>`).join('')}
    </ol>
    ${pel.surat_terbaca ? `<div class="meta">Surat Srikandi: ${pel.surat_terbaca.label_surat ? '<b>' + esc(pel.surat_terbaca.label_surat) + '</b> • ' : ''}${pel.surat_terbaca.nomor_surat ? 'nomor terbaca <b>' + esc(pel.surat_terbaca.nomor_surat) + '</b>' : 'nomor tidak terbaca'} • barcode ${pel.surat_terbaca.barcode_terbaca ? 'terbaca' : 'tidak terbaca'}${pel.surat_terbaca.tanda_tangan_elektronik ? ' • tanda tangan elektronik terbaca' : ''}</div>` : ''}
  </div>`;
}
// v1.76 — Tugas Saya bentuk TABEL ringkas (Fayhsa 16 Des 2026
// 21:22 WIB, screenshot daftar penuh): kolom Klien | Litmas/Tugas |
// Tenggat | Status/Tahap | Aksi saja. Checklist rinci, deskripsi,
// label surat, pengingat disembunyikan di modal Detail
// (openDetailTugasModal) / Langkah Tugas. Di HP kolom Litmas +
// Tenggat digabung ke sel Klien/Status (CSS .tugas-tabel), tabel
// tidak melebar keluar layar.
function tahapTugasRingkas(t) {
  const pel = t.pelaksanaan;
  if (pel && pel.alur_baru && pel.label) return pel.label;
  if (t.litmas_id && t.litmas_status) return 'Litmas ' + t.litmas_status;
  return '';
}
function tenggatTugasHTML(t) {
  const d = daysUntil(t.deadline);
  let sisa = '';
  if (d !== null && t.status !== 'SELESAI') {
    if (d < 0) sisa = ` <span class="badge danger">Lewat ${-d} hari</span>`;
    else if (d === 0) sisa = ' <span class="badge warn">Hari ini</span>';
    else if (d <= 3) sisa = ` <span class="badge warn">${d} hari lagi</span>`;
  }
  return `${fmtTgl(t.deadline)}${sisa}`;
}
function aksiTugasHTML(t) {
  const pel = t.pelaksanaan; const alurBaru = !!(pel && pel.alur_baru);
  return `<div class="btn-row tugas-aksi-tabel">${t.litmas_id ? sprintButtonsHTML(t.litmas_id, t.sprint) : ''}${t.status === 'BARU' ? `<button class="primary sm" onclick="${alurBaru ? `openMulaiTugasModal(${t.id})` : `tugasSetStatus(${t.id}, 'DIPROSES')`}">${alurBaru ? '▶ Mulai + Unggah Bukti Pelaksanaan' : '▶ Mulai'}</button>` : ''}${t.litmas_id && !(alurBaru && t.status === 'BARU') && (t.status !== 'SELESAI' || (alurBaru && pel && !pel.laporan_draft)) ? `<button class="${alurBaru ? 'primary' : 'ghost'} sm" onclick="openLangkahTugasModal(${t.id})">${alurBaru && pel && pel.foto && pel.surat_srikandi && !pel.laporan_draft ? '📎 Unggah Draft Litmas' : '📎 Unggah Bukti Pelaksanaan'}</button>` : ''}${!t.litmas_id && t.status === 'DIPROSES' ? `<button class="primary sm" onclick="tugasSetStatus(${t.id}, 'SELESAI')">✓ Selesai</button>` : ''}${alurBaru && pel.tahap === 'ANTRIAN_TPP' ? `<button class="primary sm" onclick="show('sidang', 'antrean')">Daftar Sidang TPP →</button>` : ''}${pel && pel.pengiriman_srikandi && pel.pengiriman_srikandi.diputuskan && pel.pengiriman_srikandi.status !== 'SELESAI' ? `<button class="primary sm" onclick="openKirimSrikandiModal(${t.id})">✉ Kirim Srikandi</button>` : ''}${pel && pel.tahap === 'SELESAI' ? `<button class="${t.litmas_no_registrasi ? 'ghost' : 'primary'} sm" onclick="openNomorRegLitmasModal(${t.id})">${t.litmas_no_registrasi ? 'Ubah No. Reg Litmas' : 'Update Nomor Registrasi Litmas'}</button>` : ''}<button class="ghost sm" onclick="openDetailTugasModal(${t.id})">Detail</button></div>`;
}
function renderTugasSayaTable() {
  const el = $('#tugasSayaList'); if (!el) return;
  const rows = TGS_ROWS.filter(t => !TGS.status || t.status === TGS.status);
  if (!rows.length) { el.innerHTML = emptyState('✅', 'Tidak ada tugas', TGS.status ? 'Tidak ada tugas berstatus ' + TGS.status + '.' : 'Belum ada tugas yang ditugaskan kepada Anda.'); return; }
  el.innerHTML = `<div class="table-wrap tugas-wrap"><table class="tugas-tabel">
    <thead><tr><th class="col-klien">Klien</th><th class="col-litmas">Litmas / Tugas</th><th class="col-tenggat">Tenggat</th><th class="col-status">Status / Tahap</th><th class="col-aksi">Aksi</th></tr></thead>
    <tbody>${rows.map(t => `<tr>
      <td class="col-klien"><button class="linklike" onclick="show('profil',${t.klien_id})"><b>${esc(t.klien_nama || '-')}</b></button>${noRegTampil(t) ? `<br><span class="muted small">${esc(noRegTampil(t))}</span>` : ''}<span class="tugas-hp-only muted small">${esc(t.jenis_tugas || '')}${(t.litmas_no_tampil || t.litmas_no_permintaan) ? ' • Litmas ' + esc(t.litmas_no_tampil || t.litmas_no_permintaan) : ''}</span></td>
      <td class="col-litmas"><b>${esc(t.jenis_tugas || '-')}</b>${t.sifat_tugas === 'AD_HOC' ? ' <span class="badge slate">Ad-hoc (riwayat)</span>' : ''}${(t.litmas_no_tampil || t.litmas_no_permintaan) ? `<br><span class="muted small">Litmas ${esc(t.litmas_no_tampil || t.litmas_no_permintaan)}</span>` : ''}</td>
      <td class="col-tenggat">${tenggatTugasHTML(t)}</td>
      <td class="col-status">${tugasBadgeHTML(t)}${!t.progres_litmas_label && tahapTugasRingkas(t) ? `<br><span class="muted small">${esc(tahapTugasRingkas(t))}</span>` : ''}${t.pelaksanaan && t.pelaksanaan.aksi_berikutnya ? `<br><span class="small"><b>Berikutnya:</b> ${esc(t.pelaksanaan.aksi_berikutnya.label)}</span>` : ''}${(!t.progres_litmas_label || t.progres_litmas_label === 'Alur Selesai') && t.status === 'SELESAI' && t.tgl_selesai ? `<br><span class="muted small">Selesai ${fmtTgl(t.tgl_selesai)}</span>` : ''}<span class="tugas-hp-only muted small">Tenggat ${tenggatTugasHTML(t)}</span></td>
      <td class="col-aksi">${aksiTugasHTML(t)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}
// v1.76 — Detail tugas: tempat checklist rinci + deskripsi +
// pengingat (bukan di daftar). v1.80 (Fayhsa 16 Des 2026 malam):
// semua tombol di modal ini dihilangkan kecuali close (×) bawaan
// modal + tombol Unduh checklist; aksi tugas lewat tombol di
// tabel Tugas Saya.
function openDetailTugasModal(id) {
  const t = TGS_ROWS.find(x => x.id === id);
  if (!t) { toast('Tugas tidak ditemukan.', 'err'); return; }
  const desk = deskripsiTugasBersih(t);
  const pel = t.pelaksanaan;
  openModal('Detail Tugas — ' + (t.jenis_tugas || ''),
    `<div class="form">
      <dl class="kv">
        <dt>Klien</dt><dd><b>${esc(t.klien_nama || '-')}</b>${noRegTampil(t) ? ' • ' + esc(noRegTampil(t)) : ''}</dd>
        ${(t.litmas_no_tampil || t.litmas_no_permintaan) ? `<dt>Litmas</dt><dd>${esc(t.litmas_no_tampil || t.litmas_no_permintaan)}</dd>` : ''}
        <dt>Tenggat</dt><dd>${tenggatTugasHTML(t)}</dd>
        <dt>Status</dt><dd>${tugasBadgeHTML(t)}${!t.progres_litmas_label && tahapTugasRingkas(t) ? ' ' + esc(tahapTugasRingkas(t)) : ''}${(!t.progres_litmas_label || t.progres_litmas_label === 'Alur Selesai') && t.status === 'SELESAI' && t.tgl_selesai ? ' • Selesai ' + fmtTgl(t.tgl_selesai) : ''}</dd>
        ${pel && pel.aksi_berikutnya ? `<dt>Langkah berikutnya</dt><dd><b>${esc(pel.aksi_berikutnya.label)}</b> — ${esc(pel.aksi_berikutnya.penjelasan || '')}</dd>` : ''}
        <dt>Sifat tugas</dt><dd>${esc(t.sifat_label || '-')}</dd>
        ${desk ? `<dt>Deskripsi</dt><dd>${esc(desk)}</dd>` : ''}
        ${t.pengingat_terakhir ? `<dt>Pengingat</dt><dd>${pengingatBadge(t.pengingat_terakhir)}${t.fonnte_aktif === 0 ? ' ' + fonnteNonaktifBadge(0) : ''}</dd>` : ''}
      </dl>
      ${checklistTugasHTML(t)}
    </div>`);
}
async function tugasSetStatus(id, status, rencana) {
  try {
    const body = { status };
    if (rencana) body.rencana_tanggal_pelaksanaan = rencana;
    await api('/api/tugas/' + id, { method: 'PUT', body: JSON.stringify(body) });
    toast(status === 'DIPROSES' ? 'Tugas dimulai — Pelaksanaan PK.' : status === 'SELESAI' ? 'Tugas Selesai.' : 'Status tugas diperbarui.');
    if (CUR_VIEW !== 'tugas-saya') return true;
    await renderTugasSaya($('#appView'));
    return true;
  } catch (e) { toast(e.message, 'err'); return false; }
}
function hariIniLokalISO() {
  const t = new Date();
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}
// v1.66 — Mulai tugas Litmas: pilih rencana tanggal pelaksanaan.
function openMulaiTugasModal(id) {
  const t = TGS_ROWS.find(x => x.id === id);
  if (!t) { toast('Tugas tidak ditemukan.', 'err'); return; }
  openModal('Mulai Tugas — ' + (t.jenis_tugas || ''),
    `<form id="mulaiTugasForm" onsubmit="event.preventDefault(); submitMulaiTugas(${t.id})">
      <p class="muted small">Klien: <b>${esc(t.klien_nama || '-')}</b>${(t.litmas_no_tampil || t.litmas_no_permintaan) ? ' • Litmas ' + esc(t.litmas_no_tampil || t.litmas_no_permintaan) : ''} • Tenggat ${fmtTgl(t.deadline)}</p>
      <label>Rencana tanggal pelaksanaan <span class="req">*</span></label>
      <input id="mRencanaPelaksanaan" type="date" min="${hariIniLokalISO()}" required>
      <p class="hint">Isi tanggal pelaksanaan sendiri (hari ini atau tanggal berikutnya). Sesudah Mulai, unggah foto pelaksanaan + surat tugas dari Srikandi (PDF), lalu laporan Litmas draft sekalian memilih pemeriksa Anev.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('mulaiTugasForm').requestSubmit()">▶ Mulai Pelaksanaan</button>`);
}
async function submitMulaiTugas(id) {
  const rencana = document.getElementById('mRencanaPelaksanaan').value;
  if (!rencana) { toast('Pilih rencana tanggal pelaksanaan dulu.', 'err'); return; }
  if (rencana < hariIniLokalISO()) { toast('Rencana tanggal pelaksanaan tidak boleh sebelum hari ini.', 'err'); return; }
  if (await tugasSetStatus(id, 'DIPROSES', rencana)) openLangkahTugasModal(id);
}
// v1.66 — langkah tugas Litmas: bukti, draft/revisi, diskusi.
async function openLangkahTugasModal(id) {
  let t = TGS_ROWS.find(x => x.id === id);
  if (!t) { toast('Tugas tidak ditemukan.', 'err'); return; }
  try {
    const rows = pagedRows(await api('/api/tugas')).rows;
    TGS_ROWS = rows;
    t = rows.find(x => x.id === id) || t;
    if (CUR_VIEW === 'tugas-saya') renderTugasSayaTable();
  } catch (e) { /* pakai data yang ada */ }
  const pel = t.pelaksanaan || {};
  const perluRevisi = pel.tahap === 'PERLU_PERBAIKAN';
  const alurBaruModal = !!pel.alur_baru;
  openModal('Unggah Bukti Pelaksanaan — Langkah Tugas ' + (t.jenis_tugas || ''),
    `<div class="form">
      <p class="muted small">Klien: <b>${esc(t.klien_nama || '-')}</b>${(t.litmas_no_tampil || t.litmas_no_permintaan) ? ' • Litmas ' + esc(t.litmas_no_tampil || t.litmas_no_permintaan) : ''}</p>
      ${checklistTugasHTML(t)}
      ${alurBaruModal ? '' : `<p class="hint">Unggah foto + surat Srikandi di sini.</p>`}
      <div class="modal-tabs-wrap">
      ${modalTabsHTML(alurBaruModal ? [['tabLangkahBukti', '1. Bukti'], ['tabLangkahDraft', '2. Draft & Anev'], ['tabLangkahHasil', '3. Hasil/Penggalian (opsional)']] : [['tabLangkahBukti', '1. Bukti'], ['tabLangkahHasil', '2. Hasil/Penggalian (opsional)']], (alurBaruModal && pel.foto && pel.surat_srikandi && !pel.laporan_draft) ? 'tabLangkahDraft' : 'tabLangkahBukti')}
      <div class="modal-tab-panel${alurBaruModal && pel.foto && pel.surat_srikandi && !pel.laporan_draft ? ' hidden' : ''}" id="tabLangkahBukti">
      <div class="section-label">Foto pelaksanaan + surat tugas Srikandi</div>
      <label>Foto pelaksanaan tugas (JPG/PNG, maks 10MB)${pel.foto ? ` — sudah ada ✓ ${tombolPreviewHTML(pel.foto.download_url, '⬇ Unduh', 'Foto Pelaksanaan Tugas', 'linklike')}` : ''}</label>
      <input id="mLangkahFoto" type="file" accept=".jpg,.jpeg,.png">
      <label>Surat tugas dari Srikandi (PDF, maks 10MB)${pel.surat_srikandi ? ` — sudah ada ✓ ${tombolPreviewHTML(pel.surat_srikandi.download_url, '⬇ Unduh', 'Surat Tugas', 'linklike')}` : ''}</label>
      <input id="mLangkahSurat" type="file" accept=".pdf,application/pdf">
      <label>Catatan pelaksanaan (opsional)</label><textarea id="mLangkahCatatan" rows="2" placeholder="cth: Wawancara penjamin & kunjungan rumah selesai"></textarea>
      <p class="hint">Label surat (nomor/barcode) dibaca dari PDF bila terbaca; tidak terbaca pun unggahan diterima.</p>
      <div class="modal-actions"><button class="primary" onclick="submitBuktiLangkah(${t.id}, ${t.litmas_id})">Unggah Bukti</button></div>
      </div>
      ${alurBaruModal ? `<div class="modal-tab-panel${pel.foto && pel.surat_srikandi && !pel.laporan_draft ? '' : ' hidden'}" id="tabLangkahDraft">
      <div class="section-label">Laporan Litmas draft + pemeriksa Anev</div>
      ${pel.laporan_draft ? `<p class="muted small">Laporan Litmas draft: <b>versi ${esc(pel.versi_draft || 1)}</b> ${tombolPreviewHTML(pel.laporan_draft.download_url, '⬇ Unduh', 'Laporan Litmas Draft', 'linklike')}${pel.pemeriksa ? ' • pemeriksa ' + esc(pel.pemeriksa.nama) : ''}. Unggahan revisi menggantikan draft sebelumnya (satu file saja) dan kembali ke pemeriksa Anev yang sama; versi tercatat di diskusi Anev.</p>` : '<p class="muted small">Belum ada laporan draft. Unggah draft sekalian memilih pemeriksa Anev (Pembimbing Kemasyarakatan Ahli Muda/Ahli Madya).</p>'}
      <label>${perluRevisi ? 'File revisi laporan' : 'File laporan Litmas draft'} (PDF/DOC/DOCX, maks 10MB)</label>
      <input id="mLangkahDraft" type="file" accept=".pdf,.doc,.docx">
      ${pel.pemeriksa
        ? `<p class="muted small">Pemeriksa Anev: <b>${esc(pel.pemeriksa.nama)}</b>${perluRevisi ? ' — revisi kembali ke pemeriksa yang sama.' : ' — menunggu/sedang memeriksa.'}</p>`
        : `<label>Pilih pemeriksa Anev <span class="req">*</span></label><select id="mLangkahAnev"><option value="">Memuat calon pemeriksa…</option></select>`}
      <div class="modal-actions"><button class="primary" onclick="submitDraftLangkah(${t.id}, ${t.litmas_id})">${perluRevisi ? 'Unggah Revisi Laporan' : 'Unggah Draft + Pilih Anev'}</button></div>
      <div class="modal-actions"><button class="ghost" onclick="closeModal(); openLitmasDetail(${t.litmas_id})">Diskusi Anev →</button>${pel.tahap === 'ANTRIAN_TPP' ? `<button class="primary" onclick="closeModal(); show('sidang', 'antrean')">Daftar Sidang TPP →</button>` : ''}</div>
      </div>` : ''}
      <div class="modal-tab-panel hidden" id="tabLangkahHasil">
      ${hasilPenggalianFormHTML(t)}
      </div>
      </div>
    </div>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button>`);
  if (alurBaruModal && !pel.pemeriksa) {
    try {
      const d = await api('/api/litmas/' + t.litmas_id + '/anev/calon');
      const sel = document.getElementById('mLangkahAnev');
      if (sel) {
        sel.innerHTML = '<option value="">— Pilih pemeriksa Anev —</option>'
          + (d.calon || []).map(u => `<option value="${u.id}">${esc(u.nama)} (${esc(u.jabatan_label || '')})</option>`).join('');
        if (!(d.calon || []).length) {
          sel.insertAdjacentHTML('afterend', `<p class="muted small">${pesanCalonAnevKosong(d)}</p>`);
        }
      }
    } catch (e) {
      const sel = document.getElementById('mLangkahAnev');
      if (sel) sel.innerHTML = '<option value="">Calon pemeriksa gagal dimuat</option>';
    }
  }
}
// v1.92 — Hasil/Penggalian Litmas satu pintu di Langkah Tugas PK
// penulis, TIDAK mandatory (Fayhsa 17 Des 2026): boleh kosong,
// boleh diisi sebagian, boleh dilewati — tidak menghalangi bukti,
// draft, anev, Sidang TPP, Srikandi, maupun Selesai. Field yang
// sama dengan modal Catat Pelaksanaan lama (dihapus v1.80);
// permukaan lain hanya menampilkan baca-saja.
function hasilPenggalianFormHTML(t) {
  const h = t.hasil_penggalian || {};
  const area = (id, label, nilai, contoh) => `<label>${label} <span class="muted">(opsional)</span></label><textarea id="${id}" rows="3" placeholder="${esc(contoh)}">${esc(nilai || '')}</textarea>`;
  return `<div class="section-label">Hasil / Penggalian Litmas (tidak wajib)</div>
      <p class="hint">Boleh kosong atau diisi sebagian — tidak menghalangi langkah berikutnya. Isi seperlunya saja, simpan kapan pun.</p>
      <label>Kelengkapan berkas <span class="muted">(opsional)</span></label>
      <select id="mHasilKelengkapan"><option value="">— Belum dicatat —</option>${['Lengkap', 'Belum Lengkap'].map(x => `<option ${h.kelengkapan === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      ${area('mHasilRekomendasi', 'Rekomendasi PK', h.rekomendasi, 'Rekomendasi hasil Litmas…')}
      <label>Pasal 54 <span class="muted">(opsional)</span></label><input id="mHasilPasal54" value="${esc(h.pasal54 || '')}" placeholder="Catatan Pasal 54 bila ada">
      ${area('mHasilPenggalianPenjamin', 'Wawancara penjamin', h.penggalian_penjamin, 'Hasil wawancara penjamin…')}
      ${area('mHasilPenggalianMasyarakat', 'Wawancara masyarakat', h.penggalian_masyarakat, 'Hasil wawancara masyarakat/lingkungan…')}
      ${area('mHasilPenggalianPemerintah', 'Wawancara pemerintah setempat', h.penggalian_pemerintah, 'Hasil wawancara pemerintah setempat…')}
      ${area('mHasilPenggalianLain', 'Penggalian lain-lain', h.penggalian_lain, 'Hasil penggalian lain…')}
      <div class="modal-actions"><button class="primary" onclick="submitHasilPenggalian(${t.id})">Simpan Hasil/Penggalian</button></div>`;
}
async function submitHasilPenggalian(tugasId) {
  const nilai = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const body = {
    kelengkapan: nilai('mHasilKelengkapan'),
    rekomendasi: nilai('mHasilRekomendasi'),
    pasal54: nilai('mHasilPasal54'),
    penggalian_penjamin: nilai('mHasilPenggalianPenjamin'),
    penggalian_masyarakat: nilai('mHasilPenggalianMasyarakat'),
    penggalian_pemerintah: nilai('mHasilPenggalianPemerintah'),
    penggalian_lain: nilai('mHasilPenggalianLain'),
  };
  try {
    const d = await api('/api/tugas/' + tugasId + '/hasil-penggalian', { method: 'PUT', body: JSON.stringify(body) });
    const t = TGS_ROWS.find(x => x.id === tugasId);
    if (t) t.hasil_penggalian = d.hasil_penggalian;
    toast('Hasil/Penggalian tersimpan. Boleh dilengkapi lagi kapan pun — langkah berikutnya tidak terhalang.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitBuktiLangkah(tugasId, litmasId) {
  const foto = document.getElementById('mLangkahFoto');
  const surat = document.getElementById('mLangkahSurat');
  const fd = new FormData();
  if (foto && foto.files[0]) fd.append('foto_bukti', foto.files[0]);
  if (surat && surat.files[0]) fd.append('surat_srikandi', surat.files[0]);
  const catatanEl = document.getElementById('mLangkahCatatan');
  if (catatanEl && catatanEl.value.trim()) fd.append('catatan', catatanEl.value.trim());
  if (!fd.has('foto_bukti') && !fd.has('surat_srikandi')) {
    toast('Pilih foto pelaksanaan dan/atau surat tugas Srikandi dulu.', 'err'); return;
  }
  try {
    const r = await fetch('/api/litmas/' + litmasId + '/bukti-pelaksanaan', { method: 'POST', body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Gagal mengunggah bukti — bukti TIDAK tersimpan, coba lagi');
    // v1.67 — sukses hanya bila server membuktikan tersimpan di checklist.
    const pel = d.pelaksanaan || {};
    const fotoTersimpan = !fd.has('foto_bukti') || !!pel.foto;
    const suratTersimpan = !fd.has('surat_srikandi') || !!pel.surat_srikandi;
    if (!d.ok || !fotoTersimpan || !suratTersimpan) {
      throw new Error('Bukti belum terbukti tersimpan di server — muat ulang Tugas Saya dan unggah lagi bila checklist belum tercentang');
    }
    toast('Bukti tersimpan ✓ ' + (d.surat_terbaca
      ? 'Bukti terunggah. ' + (d.surat_terbaca.label_surat ? 'Label surat: ' + d.surat_terbaca.label_surat + '. ' : '')
        + (d.surat_terbaca.nomor_surat ? 'Nomor surat terbaca: ' + d.surat_terbaca.nomor_surat + '. ' : 'Nomor surat tidak terbaca. ')
        + (d.surat_terbaca.barcode_terbaca ? 'Barcode terbaca.' : 'Barcode tidak terbaca — unggahan tetap diterima.')
      : 'foto pelaksanaan tercatat.') + (d.litmas_status === 'Selesai' ? ' Litmas Selesai otomatis (bukti lengkap).' : ''));
    if (d.litmas_status === 'Selesai') { closeModal(); if (CUR_VIEW === 'tugas-saya') show('tugas-saya'); }
    else openLangkahTugasModal(tugasId);
  } catch (e) { toast(e.message, 'err'); }
}
async function submitDraftLangkah(tugasId, litmasId) {
  const berkas = document.getElementById('mLangkahDraft');
  if (!berkas || !berkas.files[0]) { toast('Pilih file laporan Litmas draft dulu.', 'err'); return; }
  const sel = document.getElementById('mLangkahAnev');
  const fd = new FormData();
  fd.append('file', berkas.files[0]);
  if (sel) {
    if (!sel.value) { toast('Pilih pemeriksa Anev dulu.', 'err'); return; }
    fd.append('pemeriksa_id', sel.value);
  }
  try {
    const r = await fetch('/api/litmas/' + litmasId + '/laporan-draft', { method: 'POST', body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Gagal mengunggah laporan draft');
    toast('Laporan draft versi ' + d.versi + ' terunggah — sedang diperiksa Anev oleh ' + (d.pemeriksa ? d.pemeriksa.nama : '') + '.');
    openLangkahTugasModal(tugasId);
  } catch (e) { toast(e.message, 'err'); }
}

// v1.77 — action pengiriman Srikandi satu pintu di Tugas Saya PK
// penulis (Fayhsa): catat kirim, unggah PDF bertandatangan, nomor
// surat keluar/perihal, catat selesai — hanya peserta tugas ini.
// Menu Sidang TPP hanya menampilkan status. Gerbang server tetap
// endpoint finalisasi existing (keputusan ada, Sidang Selesai untuk
// kirim, PK pemilik kasus/caseload).
function openKirimSrikandiModal(id) {
  const t = TGS_ROWS.find(x => x.id === id);
  const ps = t && t.pelaksanaan && t.pelaksanaan.pengiriman_srikandi;
  if (!t || !ps) { toast('Pengiriman Srikandi tampil sesudah peserta sidang diputuskan.', 'err'); return; }
  const terkirim = !!ps.terkirim;
  openModal('Kirim Srikandi — ' + (t.klien_nama || ''),
    `<div class="form">
      <p class="muted small">Litmas <b>${esc(t.litmas_no_permintaan || '')}</b> • Sidang ${esc(ps.no_sidang || '')} ${fmtTgl(ps.tanggal_sidang)} • Hasil sidang: ${keputusanBadge(ps.keputusan)}${ps.catatan_keputusan ? ' — ' + esc(ps.catatan_keputusan) : ''}</p>
      <p>${finalisasiBadge(ps.status)}${ps.tgl_kirim_srikandi ? ' <span class="muted small">terkirim ' + fmtTgl(ps.tgl_kirim_srikandi) + '</span>' : ''}</p>
      <p class="small">${ps.sidang_selesai ? '✅' : '⬜'} Sidang Selesai (semua peserta diputuskan) &nbsp;•&nbsp; ${terkirim ? '✅' : '⬜'} Terkirim via Srikandi &nbsp;•&nbsp; ${ps.dokumen_id && ps.nomor_surat_keluar ? '✅' : '⬜'} PDF bertandatangan + nomor surat keluar</p>
      <p class="hint">Pengiriman dilakukan di aplikasi Srikandi (di luar Monalisa) — di sini PK mencatat tanggal kirimnya, lalu mengunggah kembali PDF bertandatangan Kepala beserta nomor surat keluarnya. Litmas selesai di titik kirim.</p>
      <div class="row"><label>Nomor surat keluar<input id="finNomor" value="${esc(ps.nomor_surat_keluar || '')}" placeholder="cth: B-123/PAS.5-UM.01.01/2026"></label>
      <label>Perihal<input id="finPerihal" value="${esc(ps.perihal || '')}" placeholder="cth: Laporan Hasil Sidang TPP"></label></div>
      <div class="btn-row"><button class="ghost sm" onclick="simpanFinalisasiTugas(${t.id})">Simpan Nomor &amp; Perihal</button></div>
      <div class="row"><label>Upload PDF bertandatangan (dari Srikandi)<input type="file" id="finFile" accept="application/pdf"></label></div>
      <p class="hint">Nomor + perihal dibaca otomatis dari PDF. Maks 10 MB, PDF saja.</p>
      <div class="btn-row"><button class="ghost sm" onclick="uploadFinalisasiTugas(${t.id})">Unggah PDF Bertandatangan</button>${ps.dokumen_id ? tombolPreviewHTML('/api/dokumen/' + ps.dokumen_id + '/download', 'Lihat PDF Final Srikandi', 'Laporan Hasil Sidang TPP (Srikandi)', 'ghost sm') : ''}</div>
    </div>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button>
     ${!terkirim ? (ps.boleh_kirim
        ? `<button class="gold" onclick="kirimSrikandiTugas(${t.id})">Catat Sudah Dikirim via Srikandi</button>`
        : `<button class="gold" disabled title="Sidang Selesai dulu (semua peserta diputuskan) sebelum laporan dikirim.">Catat Sudah Dikirim via Srikandi</button>`) : ''}
     ${terkirim && ps.status !== 'MENUNGGU_TTD' && ps.status !== 'SELESAI' ? `<button class="gold" onclick="updateFinalisasiTugas(${t.id}, {status:'MENUNGGU_TTD'})">Sudah Ditandatangani di Srikandi</button>` : ''}
     ${ps.boleh_selesai ? `<button class="primary" onclick="updateFinalisasiTugas(${t.id}, {status:'SELESAI'})">Catat Pengiriman Srikandi Selesai</button>` : ''}`);
}
async function updateFinalisasiTugas(tugasId, body) {
  const t = TGS_ROWS.find(x => x.id === tugasId);
  const ps = t && t.pelaksanaan && t.pelaksanaan.pengiriman_srikandi;
  if (!ps) return;
  try {
    await api('/api/sidang/' + ps.sidang_id + '/finalisasi', { method: 'PUT',
      body: JSON.stringify({ ...body, peserta_ids: [ps.sidang_klien_id] }) });
    toast('Pengiriman Srikandi diperbarui.');
    closeModal();
    if (CUR_VIEW === 'tugas-saya') await renderTugasSaya($('#appView'));
  } catch (e) { toast(e.message, 'err'); }
}
function kirimSrikandiTugas(tugasId) {
  confirmModal('Catat Sudah Dikirim via Srikandi', 'Pastikan laporan sudah dikirim melalui aplikasi Srikandi (di luar Monalisa). Monalisa hanya akan mencatat tanggal kirim hari ini dan siapa pengirimnya. Lanjutkan?', 'Ya, Sudah Dikirim', () => updateFinalisasiTugas(tugasId, { status: 'DIKIRIM_SRIKANDI' }));
}
async function simpanFinalisasiTugas(tugasId) {
  await updateFinalisasiTugas(tugasId, { nomor_surat_keluar: $('#finNomor').value.trim(), perihal: $('#finPerihal').value.trim() });
}
async function uploadFinalisasiTugas(tugasId) {
  const t = TGS_ROWS.find(x => x.id === tugasId);
  const ps = t && t.pelaksanaan && t.pelaksanaan.pengiriman_srikandi;
  const f = $('#finFile');
  if (!ps) return;
  if (!f || !f.files.length) { toast('Pilih file PDF bertandatangan dulu.', 'err'); return; }
  const fd = new FormData(); fd.append('file', f.files[0]);
  fd.append('peserta_ids', JSON.stringify([ps.sidang_klien_id]));
  try {
    const r = await fetch('/api/sidang/' + ps.sidang_id + '/finalisasi/upload', { method: 'POST', body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
    toast('PDF bertandatangan terunggah' + (d.ekstraksi && d.ekstraksi.nomor_surat_keluar ? ' — nomor terbaca: ' + d.ekstraksi.nomor_surat_keluar : '') + '.');
    closeModal();
    if (CUR_VIEW === 'tugas-saya') await renderTugasSaya($('#appView'));
  } catch (e) { toast(e.message, 'err'); }
}

// v1.85 — action PK sesudah final Srikandi: update nomor reg
// Litmas ber-tahun (WP.10.PAS.8/PK.07.01/XXX/2026). PK cukup isi
// urutannya; tahun dari server (tahun penyelesaian). Nomor sprint
// tetap tanpa tahun dan tidak diubah di sini.
function openNomorRegLitmasModal(id) {
  const t = TGS_ROWS.find(x => x.id === id);
  if (!t || !t.pelaksanaan || t.pelaksanaan.tahap !== 'SELESAI') {
    toast('Nomor reg Litmas diisi setelah laporan final Srikandi ter-upload.', 'err'); return;
  }
  const tahun = t.pelaksanaan.tahun_reg_litmas || new Date().getFullYear();
  const urutanLama = t.litmas_no_registrasi
    ? (String(t.litmas_no_registrasi).match(/\/PK\.07\.01\/(\d+)\//) || [])[1] || '' : '';
  openModal('Update Nomor Registrasi Litmas — ' + (t.klien_nama || ''),
    `<div class="form">
      <p class="muted small">Litmas <b>${esc(t.litmas_no_permintaan || '')}</b> sudah Selesai (laporan final Srikandi ter-upload). Isi nomor registrasi Litmas-nya:</p>
      <label>Nomor reg Litmas</label>
      <div class="row" style="align-items:center;gap:6px">
        <span>${esc(INST.kode_surat || 'WP.10.PAS.8')}/PK.07.01/</span>
        <input id="mNoRegLitmasUrutan" inputmode="numeric" placeholder="XXX" value="${esc(urutanLama)}" style="max-width:110px">
        <span>/${esc(String(tahun))}</span>
      </div>
      <p class="hint">Urutan angka sesuai nomor sebenarnya. Tahun mengikuti penyelesaian Litmas.</p>
    </div>`,
    `<button class="ghost" onclick="closeModal()">Batal</button>
     <button class="primary" onclick="simpanNomorRegLitmas(${t.id})">Simpan Nomor Reg Litmas</button>`);
}
async function simpanNomorRegLitmas(tugasId) {
  const urutan = ($('#mNoRegLitmasUrutan').value || '').trim();
  if (!/^\d{1,6}$/.test(urutan)) { toast('Urutan nomor reg Litmas harus angka.', 'err'); return; }
  try {
    const d = await api('/api/tugas/' + tugasId + '/nomor-reg-litmas', { method: 'PUT',
      body: JSON.stringify({ urutan }) });
    toast('Nomor reg Litmas tersimpan: ' + d.no_registrasi_litmas);
    closeModal();
    if (CUR_VIEW === 'tugas-saya') await renderTugasSaya($('#appView'));
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Tugas PK (Kepala/Kasi/Kasubsi/Admin TU) ---------- */
const TUGPK = { pk_id: '', status: '', q: '' };
let TUGPK_ROWS = [];
async function renderTugasPK(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Tugas PK</h2><p class="muted" style="margin:0">Tugas lahir dari assign layanan + penunjukan PK. Klien Aktif Bimbingan dialihkan ke PK lain dari Profil Klien 360 (tombol Alihkan ke PK Lain).</p></div></div>
    <div class="toolbar">
      <div class="search"><input placeholder="Cari nama klien / jenis tugas…" value="${esc(TUGPK.q)}" oninput="TUGPK.q=this.value; debounced('tugpk', renderTugasPKTable)"></div>
      <select onchange="TUGPK.pk_id=this.value; loadTugasPKList()"><option value="">Semua PK</option>${PKLIST.map(p => `<option value="${p.id}" ${String(TUGPK.pk_id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
      <select onchange="TUGPK.status=this.value; loadTugasPKList()"><option value="">Semua status</option>${[['BARU', 'Tugas Baru'], ['DIPROSES', 'Tugas Diproses'], ['SELESAI', 'Tugas Selesai']].map(([val, lab]) => `<option value="${val}" ${TUGPK.status === val ? 'selected' : ''}>${lab}</option>`).join('')}</select>
    </div>
    <div id="tugasPkList">${skeletonSection('daftar')}</div>
  </div>`;
  loadTugasPKList();
}
async function loadTugasPKList() {
  const el = $('#tugasPkList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  const qs = new URLSearchParams();
  if (TUGPK.pk_id) qs.set('pk_id', TUGPK.pk_id);
  if (TUGPK.status) qs.set('status', TUGPK.status);
  try {
    TUGPK_ROWS = pagedRows(await api('/api/tugas' + (qs.toString() ? '?' + qs.toString() : ''))).rows;
    renderTugasPKTable();
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat tugas: ${esc(e.message)}</div><p class="muted small">Coba muat ulang; bila tetap gagal, hubungi Admin TU.</p>`; }
}
function renderTugasPKTable() {
  const el = $('#tugasPkList'); if (!el) return;
  const q = (TUGPK.q || '').toLowerCase();
  const rows = TUGPK_ROWS.filter(t => !q || (t.klien_nama || '').toLowerCase().includes(q) || (t.jenis_tugas || '').toLowerCase().includes(q));
  if (!rows.length) { el.innerHTML = emptyState('📋', 'Tidak ada tugas yang cocok', 'Coba ubah kata kunci atau hapus filter PK / status.'); return; }
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Jenis Tugas</th><th>Klien</th><th>PK</th><th>Tenggat</th><th>Status</th><th></th></tr></thead><tbody>
  ${rows.map(t => { const d = daysUntil(t.deadline); return `<tr>
    <td><b>${esc(t.jenis_tugas)}</b> <span class="badge ${t.sifat_tugas === 'AD_HOC' ? 'slate' : 'info'}">${esc(t.sifat_label || (t.sifat_tugas === 'AD_HOC' ? 'Ad-hoc (non-layanan, riwayat)' : 'Penunjukan PK (layanan)'))}</span>${t.deskripsi ? `<br><span class="muted small">${esc(t.deskripsi)}</span>` : ''}</td>
    <td><button class="linklike" onclick="show('profil',${t.klien_id})">${esc(t.klien_nama || '-')}</button><br><span class="muted small">${esc(noRegTampil(t))}</span></td>
    <td>${esc(t.pk_nama || '-')}</td>
    <td>${fmtTgl(t.deadline)}${d !== null && d < 0 && t.status !== 'SELESAI' ? `<br><span class="badge danger">Lewat ${-d} hari</span>` : ''}</td>
    <td>${tugasBadgeHTML(t)}${t.pelaksanaan && t.pelaksanaan.alur_baru && (!t.progres_litmas_label || t.pelaksanaan.rencana_tanggal_pelaksanaan || t.pelaksanaan.versi_draft) ? `<br><span class="muted small">${!t.progres_litmas_label ? esc(t.pelaksanaan.label) : ''}${t.pelaksanaan.rencana_tanggal_pelaksanaan ? (t.progres_litmas_label ? 'rencana ' : ' • rencana ') + fmtTgl(t.pelaksanaan.rencana_tanggal_pelaksanaan) : ''}${t.pelaksanaan.versi_draft ? ' • draft v' + esc(t.pelaksanaan.versi_draft) : ''}</span>` : ''}</td>
    <td>${t.status !== 'SELESAI' && t.sifat_tugas !== 'AD_HOC' && bisaBagianRegistrasi() ? `<button class="ghost sm" onclick="openAlihTugasModal(${t.id})">⇄ Alihkan</button>` : ''}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
// v1.91 — Alih PK klien pembimbingan aktif dari Profil Klien 360.
// Satu pintu jelas untuk klien Aktif Bimbingan (tombol hanya tampil
// bila server menandai boleh_alih_pk: Bagian Registrasi/Admin TU);
// alih per tugas berjalan di Tugas PK tetap ada untuk episode lain.
function riwayatAlihPkHTML(k) {
  const rows = (k && k.riwayat_alih_pk) || [];
  if (!rows.length) return '';
  return `<div class="divider"></div><h3>Riwayat Alih PK</h3>
    <ul class="timeline">${rows.map(a => `<li><b>${esc(a.aksi)}</b> — ${esc(a.detail || '')}<br><small class="muted">${fmtTgl(a.created_at)}${a.user_nama ? ' • oleh ' + esc(a.user_nama) : ''}</small></li>`).join('')}</ul>`;
}
function openAlihPkKlienModal() {
  const k = CUR_KLIEN;
  if (!k || !k.boleh_alih_pk) { toast('Alih PK hanya untuk klien Aktif Bimbingan, oleh Bagian Registrasi/Admin TU.', 'err'); return; }
  const pkLama = k.pk_pembimbingan || {};
  const pilihan = PKLIST.filter(p => String(p.id) !== String(pkLama.id || ''));
  openModal('Alihkan ke PK Lain — ' + (k.nama || ''),
    `<form id="alihPkForm" onsubmit="event.preventDefault(); submitAlihPkKlien()">
      <p class="muted small">Klien: <b>${esc(k.nama || '-')}</b> • PK saat ini: <b>${esc(pkLama.nama || 'belum ada')}</b></p>
      <label>PK pengganti <span class="req">*</span></label>
      <select id="mAlihPkBaru" required><option value="">— Pilih PK pengganti —</option>${pilihan.map(p => `<option value="${p.id}">${esc(p.nama)} (${esc(seksiLabel(p.seksi))})</option>`).join('')}</select>
      <label>Alasan pengalihan <span class="req">*</span></label>
      <textarea id="mAlihPkAlasan" rows="3" placeholder="cth: PK pindah kantor / cuti / penyesuaian beban kerja" required></textarea>
      <p class="hint">Caseload dan tugas yang masih berjalan pindah ke PK pengganti; riwayat alih tercatat di profil ini.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('alihPkForm').requestSubmit()">Alihkan PK</button>`);
}
async function submitAlihPkKlien() {
  const k = CUR_KLIEN;
  const pkId = $('#mAlihPkBaru').value;
  const alasan = $('#mAlihPkAlasan').value.trim();
  if (!pkId) { toast('Pilih PK pengganti dulu.', 'err'); return; }
  if (!alasan) { toast('Alasan pengalihan wajib diisi.', 'err'); return; }
  try {
    const r = await api('/api/klien/' + k.id + '/alih-pk', { method: 'POST', body: JSON.stringify({ pk_id: Number(pkId), alasan_alih: alasan }) });
    closeModal();
    toast('Klien dialihkan ke PK ' + ((r.pk_baru && r.pk_baru.nama) || 'pengganti') + '.');
    if (CUR_VIEW === 'profil') await profil(k.id);
  } catch (e) { toast(e.message, 'err'); }
}
function openAlihTugasModal(id) {
  const t = TUGPK_ROWS.find(x => x.id === id);
  if (!t) { toast('Tugas tidak ditemukan.', 'err'); return; }
  openModal('Alih Penunjukan PK — ' + (t.jenis_tugas || ''),
    `<form id="alihForm" onsubmit="event.preventDefault(); submitAlihTugas(${t.id})">
      <p class="muted small">Klien: <b>${esc(t.klien_nama || '-')}</b> • PK saat ini: <b>${esc(t.pk_nama || '-')}</b> • Alih resmi memperbarui semua salinan sekaligus.</p>
      <label>PK baru <span class="req">*</span></label><select id="mAlihPk" required><option value="">— Pilih PK baru —</option>${PKLIST.filter(p => String(p.id) !== String(t.pk_id)).map(p => `<option value="${p.id}">${esc(p.nama)} (${esc(seksiLabel(p.seksi))})</option>`).join('')}</select>
      <label>Alasan pengalihan <span class="req">*</span></label><textarea id="mAlihAlasan" rows="3" placeholder="Alasan pengalihan tugas…" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('alihForm').requestSubmit()">Alihkan Tugas</button>`);
}
async function submitAlihTugas(id) {
  const pkId = $('#mAlihPk').value;
  const alasan = $('#mAlihAlasan').value.trim();
  if (!pkId) { toast('Pilih PK baru dulu.', 'err'); return; }
  if (!alasan) { toast('Alasan pengalihan wajib diisi.', 'err'); return; }
  try {
    await api('/api/tugas/' + id, { method: 'PUT', body: JSON.stringify({ pk_id: Number(pkId), alasan_alih: alasan }) });
    closeModal(); toast('Tugas dialihkan.');
    loadTugasPKList();
  } catch (e) { toast(e.message, 'err'); }
}
/* ---------- Profil Klien 360 v1.4: Penjamin & Tugas PK ---------- */
// v1.56 — form penjamin terkait identitas saja: tidak ada field
// permohonan/surat kesiapan penjamin (urusan Lapas/Rutan);
// mandatory tetap nama + hubungan. Data lama terbaca riwayat.
function penjaminFormHTML(p, pj) {
  const v = pj || {};
  // v1.73 — form penjamin satu tugas sekali tampil: tab Identitas /
  // Alamat & Kontak (field tetap di DOM, ID tidak berubah).
  return `<div class="modal-tabs-wrap">
  ${modalTabsHTML([[p + 'TabIdentitas', 'Identitas'], [p + 'TabAlamat', 'Alamat & Kontak']], p + 'TabIdentitas')}
  <div class="modal-tab-panel" id="${p}TabIdentitas"><div class="form-grid">
    <div><label>Nama penjamin <span class="req">*</span></label><input id="${p}Nama" placeholder="Nama lengkap penjamin" value="${esc(v.nama || '')}"></div>
    <div><label>Hubungan dengan klien <span class="req">*</span></label><input id="${p}Hubungan" placeholder="Pilih / ketik hubungan" list="dl-hubungan" value="${esc(v.hubungan || '')}"></div>
    <div><label>Agama penjamin</label><select id="${p}Agama">${agamaOptions(v.agama || '')}</select></div>
    <div><label>Tempat lahir</label><input id="${p}TempatLahir" placeholder="cth: Jakarta" value="${esc(v.tempat_lahir || '')}"></div>
    <div><label>Tanggal lahir</label><input id="${p}TglLahir" type="date" value="${esc(v.tgl_lahir || '')}" onchange="perbaruiUmurOtomatis('${p}TglLahir','${p}UmurInfo')"><p class="hint" id="${p}UmurInfo">${v.tgl_lahir ? 'Umur: ' + umurLabel(v.tgl_lahir) : 'Umur otomatis.'}</p></div>
    <div><label>Pendidikan penjamin</label><input id="${p}Pendidikan" placeholder="Pilih / ketik pendidikan" list="dl-pendidikan" value="${esc(v.pendidikan_terakhir || '')}"></div>
    <div><label>Pekerjaan penjamin</label><input id="${p}Pekerjaan" placeholder="Pilih / ketik pekerjaan" list="dl-pekerjaan" value="${esc(v.pekerjaan || '')}"></div>
  </div></div>
  <div class="modal-tab-panel hidden" id="${p}TabAlamat"><div class="form-grid">
    <div class="full"><label>Alamat jalan penjamin</label><input id="${p}Alamat" placeholder="Jl. … No. …, RT/RW" value="${esc(v.alamat || '')}"></div>
    <div><label>Kelurahan penjamin</label><input id="${p}Kelurahan" placeholder="Pilih / ketik kelurahan" list="dl-kelurahan" value="${esc(v.kelurahan || '')}" oninput="perbaruiKecamatanPenjamin('${p}')"><p class="hint" id="${p}KecamatanInfo">${esc(v.kecamatan ? 'Kecamatan ' + v.kecamatan : 'Kecamatan otomatis.')}</p></div>
    <div><label>No HP penjamin</label><input id="${p}Telp" type="tel" inputmode="tel" data-no-hp placeholder="08xxxxxxxxxx" value="${esc(v.no_telp || '')}"></div>
    <div><label>No KTP</label><input id="${p}Ktp" placeholder="16 digit NIK penjamin" inputmode="numeric" maxlength="16" pattern="[0-9]{16}" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,16)" value="${esc(v.no_ktp || '')}"></div>
    <div><label>No KK</label><input id="${p}Kk" placeholder="No Kartu Keluarga" value="${esc(v.no_kk || '')}"></div>
  </div></div>
  </div>`;
}
// v1.42 — ringkasan kelurahan/kecamatan penjamin untuk tampilan daftar
// (kosong bila keduanya belum terisi, mis. data lama).
function penjaminKelKec(p) {
  const bagian = [
    p && p.kelurahan ? 'Kel. ' + p.kelurahan : '',
    p && p.kecamatan ? 'Kec. ' + p.kecamatan : '',
  ].filter(Boolean);
  return bagian.join(', ');
}
function penjaminFormBody(p) {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const kelurahan = v(p + 'Kelurahan') || null;
  const wilayah = wilayahDariKelurahanNama(kelurahan);
  return { nama: v(p + 'Nama'), hubungan: v(p + 'Hubungan') || null, agama: v(p + 'Agama') || null, tempat_lahir: v(p + 'TempatLahir') || null, tgl_lahir: v(p + 'TglLahir') || null, pendidikan_terakhir: v(p + 'Pendidikan') || null, alamat: v(p + 'Alamat') || null, kelurahan, kecamatan: (wilayah && wilayah.kecamatan) || null, no_telp: v(p + 'Telp') || null, pekerjaan: v(p + 'Pekerjaan') || null, no_ktp: v(p + 'Ktp') || null, no_kk: v(p + 'Kk') || null };
}
function penjaminSectionHTML(k) {
  const list = k.penjamin || [];
  const canReg = bisaBagianRegistrasi(); // v1.50 gerbang UI sama server: Bagian Registrasi/Admin TU
  // v1.38 — keadaan kosong penjamin jelas: belum ada sama sekali, atau
  // ada riwayat tapi tidak satu pun yang aktif.
  const adaAktif = list.some(p => (p.status || 'Aktif') === 'Aktif');
  return `<div class="divider"></div>
  <div class="card-head"><h3>Penjamin</h3>${canReg ? `<button class="primary sm noprint" onclick="openPenjaminModal(${k.id})">+ Tambah Penjamin</button>` : ''}</div>
  ${list.length && !adaAktif ? penjaminKosongHTML('Tidak ada penjamin aktif', 'Penjamin yang tercatat di bawah ini semuanya tidak aktif.') : ''}
  ${list.length ? `<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Hubungan</th><th>Wilayah</th><th>No HP Penjamin</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(p => `<tr><td><b>${esc(p.nama)}</b>${p.alamat ? `<br><span class="muted small">${esc(p.alamat)}</span>` : ''}${[p.agama, p.pendidikan_terakhir, p.pekerjaan].filter(Boolean).length ? `<br><span class="muted small">${[p.agama, p.pendidikan_terakhir, p.pekerjaan].filter(Boolean).map(esc).join(' • ')}</span>` : ''}</td><td>${esc(p.hubungan || '-')}</td><td>${esc(penjaminKelKec(p) || '-')}</td><td>${p.no_telp ? esc(p.no_telp) : '<span class="ringkas-kosong">Belum ada nomor</span>' + ((p.status || 'Aktif') === 'Aktif' ? `<br><span class="muted small">${canReg ? 'Lengkapi lewat tombol Ubah.' : 'Minta Bagian Registrasi melengkapinya.'}</span>` : '')}${p.no_ktp ? `<br><span class="muted small">KTP ${esc(p.no_ktp)}</span>` : ''}</td>
    <td><span class="badge ${p.status === 'Aktif' ? '' : 'slate'}">${p.status === 'Aktif' ? 'Aktif' : 'Tidak Aktif (riwayat)'}</span></td>
    <td>${canReg ? `<button class="ghost sm noprint" onclick="openUbahPenjaminModal(${k.id}, ${p.id})">Ubah</button> ` : ''}${canReg ? `<button class="ghost sm noprint" onclick="togglePenjaminStatus(${k.id}, ${p.id}, '${esc(p.status || 'Aktif')}')">${p.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>` : ''} ${bisaArsip() ? `<button class="ghost sm noprint" onclick="openArsipModal('penjamin', ${p.id}, '${esc(p.nama)}', 'profil')">Arsipkan</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div>` : penjaminKosongHTML('Belum ada penjamin tercatat', canReg ? 'Tambahkan lewat tombol + Tambah Penjamin.' : 'Belum ada penjamin untuk klien ini.')}`;
}
function tugasSectionHTML(k) {
  const list = k.tugas || [];
  return `<div class="divider"></div>
  <div class="card-head"><h3>Tugas PK terkait</h3>${can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']) ? `<button class="ghost sm noprint" onclick="show('tugas-pk')">Lihat Semua Tugas PK →</button>` : ''}</div>
  ${list.length ? list.map(t => `<div class="list-row"><div class="grow"><b>${esc(t.jenis_tugas)}</b><div class="meta">PK: ${esc(t.pk_nama || '-')} • Tenggat ${fmtTgl(t.deadline)}${t.deskripsi ? ' • ' + esc(t.deskripsi) : ''}</div></div>${tugasBadgeHTML(t)}</div>`).join('') : '<p class="muted small">Belum ada tugas PK untuk klien ini.</p>'}`;
}
function openPenjaminModal(kid) {
  if (!kid) { toast('Pilih klien dulu — penjamin hanya bisa didaftarkan untuk klien yang sudah dipilih/terdaftar.', 'err'); return; }
  openModal('Tambah Penjamin',
    `<form id="penjaminForm" onsubmit="event.preventDefault(); submitPenjamin(${kid})">
      ${penjaminFormHTML('mPj')}
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penjaminForm').requestSubmit()">Simpan Penjamin</button>`);
}
function openUbahPenjaminModal(kid, pid) {
  const pj = ((CUR_KLIEN && CUR_KLIEN.penjamin) || []).find(x => Number(x.id) === Number(pid))
    || ((REGW && REGW.penjamin) || []).find(x => Number(x.id) === Number(pid)); // v1.82 wizard Ubah Data
  if (!pj) { toast('Data penjamin tidak ditemukan. Muat ulang halaman.', 'err'); return; }
  openModal('Ubah Penjamin',
    `<form id="penjaminForm" onsubmit="event.preventDefault(); submitUbahPenjamin(${kid}, ${pid})">
      ${penjaminFormHTML('mPj', pj)}
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('penjaminForm').requestSubmit()">Simpan Perubahan</button>`);
}
async function submitUbahPenjamin(kid, pid) {
  const body = penjaminFormBody('mPj');
  if (!body.nama) { toast('Nama penjamin wajib diisi.', 'err'); return; }
  try {
    await api('/api/klien/' + kid + '/penjamin/' + pid, { method: 'PUT', body: JSON.stringify(body) });
    closeModal(); toast('Penjamin diperbarui.');
    if (CUR_VIEW === 'registrasi-wizard' && REGW && Number(REGW.klienId) === Number(kid)) {
      await regWizLoadPenjamin(); refreshRegWizard(); return; // v1.82
    }
    if (CUR_VIEW !== 'profil') return;
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
async function submitPenjamin(kid) {
  if (!kid) { toast('Pilih klien dulu — penjamin hanya bisa didaftarkan untuk klien yang sudah dipilih/terdaftar.', 'err'); return; }
  const body = penjaminFormBody('mPj');
  if (!body.nama) { toast('Nama penjamin wajib diisi.', 'err'); return; }
  try {
    await api('/api/klien/' + kid + '/penjamin', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Penjamin ditambahkan.');
    if (CUR_VIEW !== 'profil') return; // v1.20.3
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
async function togglePenjaminStatus(kid, pid, curStatus) {
  const next = curStatus === 'Aktif' ? 'Tidak Aktif' : 'Aktif';
  try {
    await api('/api/klien/' + kid + '/penjamin/' + pid, { method: 'PUT', body: JSON.stringify({ status: next }) });
    toast('Status penjamin diubah menjadi ' + next + '.');
    if (CUR_VIEW !== 'profil') return; // v1.20.3
    await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- v1.60 — Overlay loading logo brand putih ---------- */
// Overlay loading persis contoh animasi Fayhsa: logo putih M
// segi enam transparan (logo-mark-putih.svg di index.html)
// masuk scale+blur overshoot + glow emas + sapuan cahaya reveal
// loop + teks naik bertahap + bilah progress (CSS), ditambah
// partikel emas melayang di canvas #loadingPartikel seperti
// contoh (maks 46 titik, lebih sedikit di layar sempit supaya
// ringan di HP; berhenti total begitu overlay hilang).
// Logo sidebar tidak diubah; particle portrait v1.62 hanya di
// skeleton sesudah masuk aplikasi. v2.03: animasi overlay
// diperlambat + tampil minimum 3,4 detik supaya satu siklus
// animasi penuh selesai dulu (logo masuk 2,3 dtk, teks
// terakhir selesai 3,05 dtk, sapuan cahaya pertama selesai
// menyapu +-3,24 dtk); hideLoadingOverlay() yang dipanggil
// lebih awal (dashboard sudah siap) ditunda sampai minimum
// itu, dan failsafe tetap memaksa hilang pada 5 detik.
// v2.06 (Fayhsa 19 Des 2026: "Loading awal pas buka page di
// pindah ke loading setelah login aja deh") — overlay ini
// TIDAK lagi tampil saat membuka halaman sebelum login:
// elemen mulai .gone di index.html, form login (gedung +
// urutan masuk v2.02-v2.04) tampil langsung begitu cek sesi
// memastikan belum login. Overlay baru diputar dari awal
// tampilkanLoadingSetelahLoginV206() di start() — satu pintu
// untuk login berhasil, ganti password selesai, dan sesi
// masih aktif saat buka page — lalu hilang sesudah minimum
// 3,4 dtk DAN aplikasi siap (hideLoadingOverlay di akhir
// start()), failsafe 5 detik tetap. Selama overlay tampil
// LOADING_HIDDEN false, jadi overlay skeleton menu v2.05
// tidak dobel di dashboard pertama; sesudah overlay hilang
// navigasi menu memakai skeleton seperti biasa. Urutan masuk
// login tetap digerbang .anim-masuk-jalan
// (putarAnimasiMasukAuthV204) dan diputar ulang tiap
// login/ganti password ditampilkan; sesi aktif saat buka
// page tidak pernah memutarnya (kartu login tidak berkedip,
// hanya gedung sesaat selagi cek sesi lokal berjalan).
// Reduced-motion: tanpa partikel, logo statis + shine
// disembunyikan (CSS), dan TANPA tampil minimum — overlay
// hilang begitu aplikasi siap.
const LOADING_MIN_V203 = 3400;
let LOADING_HIDDEN = true; // v2.06 overlay tidak tampil sebelum login
let LOADING_MULAI = 0, LOADING_TUNDA = null, LOADING_FAILSAFE = null;
let LOADING_SEQ_V207 = 0; // v2.07 token fade: timer fade lama tidak menyembunyikan overlay yang baru diputar lagi
let partikelRaf = 0, partikelResize = null;
function mulaiPartikelLoading() {
  const c = document.getElementById('loadingPartikel');
  if (!c || !c.getContext) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const x = c.getContext('2d');
  let W = 0, H = 0;
  const ukur = () => { W = c.width = window.innerWidth; H = c.height = window.innerHeight; };
  ukur();
  partikelResize = ukur;
  window.addEventListener('resize', ukur);
  const jumlah = Math.min(46, Math.max(24, Math.round(window.innerWidth / 24)));
  const ps = [];
  for (let i = 0; i < jumlah; i++) ps.push({
    x: Math.random() * window.innerWidth,
    y: window.innerHeight * .25 + Math.random() * window.innerHeight * .6,
    r: Math.random() * 2 + .6, s: Math.random() * .45 + .15, a: Math.random() * Math.PI * 2,
  });
  const gambar = () => {
    if (LOADING_HIDDEN) return;
    x.clearRect(0, 0, W, H);
    for (const q of ps) {
      q.y -= q.s; q.x += Math.sin(q.a += .012) * .25;
      if (q.y < H * .12) { q.y = H * .88; q.x = Math.random() * W; }
      x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7);
      x.fillStyle = 'rgba(232,201,106,.55)'; x.fill();
    }
    partikelRaf = requestAnimationFrame(gambar);
  };
  partikelRaf = requestAnimationFrame(gambar);
}
function berhentiPartikelLoading() {
  if (partikelRaf) cancelAnimationFrame(partikelRaf);
  partikelRaf = 0;
  if (partikelResize) window.removeEventListener('resize', partikelResize);
  partikelResize = null;
}
// v2.06 — putar overlay loading sesudah login dari awal:
// lepas .gone/.hide (animasi CSS anak mulai lagi dari nol),
// partikel jalan lagi, minimum + failsafe dihitung dari sini.
// Sudah tampil = tidak di-restart (start() bisa terpanggil
// ulang, overlay tetap satu).
// v2.10 — elemen overlay TIDAK ada di markup awal; dibuat di
// sini, satu-satunya pintu, hanya sesudah aksi Masuk/ganti
// password eksplisit (start(true)). Isi sama persis overlay
// lama: logo asli tanpa bentuk tambahan + shine loop, teks,
// bilah, versi. Dibuang dari dokumen oleh hideLoadingOverlay.
function buatOverlayLoadingV210() {
  try {
    const ov = document.createElement('div');
    ov.id = 'loadingOverlay';
    ov.className = 'overlay-sesudah-login-v211'; // v2.11 satu-satunya overlay yang boleh tampil (CSS membuang yang tanpa kelas ini)
    ov.setAttribute('role', 'status');
    ov.setAttribute('aria-label', 'Memuat MONALISA');
    const logo = (typeof INST !== 'undefined' && INST && INST.logo) || 'logo-mark-putih.svg';
    const singkat = (typeof INST !== 'undefined' && INST && INST.nama_singkat) || '';
    ov.innerHTML = '<canvas id="loadingPartikel" class="loading-partikel" aria-hidden="true"></canvas>'
      + '<div class="loading-stage">'
      + '<div class="loading-brand-logo"><img src="' + esc(logo) + '" alt="Logo MONALISA"><span class="logo-shine logo-shine-brand" aria-hidden="true"></span></div>'
      + '<div class="loading-brand">MONALISA</div>'
      + '<div class="loading-sub">Monitoring Evaluasi Kinerja Pelayanan Publik<br>' + esc(singkat) + '</div>'
      + '<div class="loading-bar" aria-hidden="true"><i></i></div>'
      + '<div class="loading-text">Memuat aplikasi...</div>'
      + '<div class="loading-versi" data-app-version>' + esc(APP_VERSION) + '</div>'
      + '</div>';
    document.body.appendChild(ov);
    return ov;
  } catch (e) { return null; }
}
function tampilkanLoadingSetelahLoginV206() {
  tandaiMasukEksplisitV211(true); // v2.11 aksi Masuk eksplisit: penjaga head mengizinkan overlay ini
  let ov = document.getElementById('loadingOverlay');
  // v2.11 — elemen asing tanpa kelas sah (markup versi lama)
  // tidak dipakai ulang: dibuang, overlay sah dibuat segar
  // lengkap dengan nomor versi tercetak.
  if (ov && !(ov.classList && ov.classList.contains('overlay-sesudah-login-v211'))) {
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
  }
  if (!ov) ov = buatOverlayLoadingV210(); // v2.10 lahir hanya sesudah login eksplisit
  if (!ov) { LOADING_HIDDEN = true; return; }
  // v2.09 — sudah tampil sah (cap sengaja segar) = tidak restart;
  // keadaan DOM yang menentukan, bukan hanya bendera, supaya
  // bendera yang tak sinkron (penjaga inline/bfcache) tidak
  // membuat overlay tampil tanpa jalur lepas atau sebaliknya.
  const sengajaLama = ov.dataset ? Number(ov.dataset.sengaja || 0) : 0;
  if (!LOADING_HIDDEN && !ov.classList.contains('gone') && sengajaLama
      && Date.now() - sengajaLama < 6000) return;
  LOADING_HIDDEN = false;
  // v2.09 — cap sengaja dipasang SEBELUM overlay ditampilkan:
  // penjaga inline hanya membiarkan overlay ber-cap segar di
  // atas aplikasi; tanpa cap ini overlay langsung dilepas.
  try { if (ov.dataset) ov.dataset.sengaja = String(Date.now()); } catch (e) {}
  try { ov.hidden = false; if (ov.style) ov.style.display = ''; } catch (e) {}
  LOADING_SEQ_V207++;
  LOADING_MULAI = Date.now();
  if (LOADING_TUNDA) { clearTimeout(LOADING_TUNDA); LOADING_TUNDA = null; }
  if (LOADING_FAILSAFE) { clearTimeout(LOADING_FAILSAFE); LOADING_FAILSAFE = null; }
  ov.classList.remove('hide', 'gone');
  void ov.offsetWidth; /* reflow: animasi overlay mulai dari awal */
  // v2.07 — failsafe dipasang SEBELUM partikel: dulu urutannya
  // terbalik, jadi galat di mulaiPartikelLoading() membuat
  // failsafe tidak pernah terpasang dan overlay menahan layar
  // selamanya. Partikel kini juga dibungkus try/catch.
  LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);
  try { mulaiPartikelLoading(); } catch (e) { /* partikel gagal: overlay tetap tampil + failsafe jalan */ }
}
// v2.04 — putar (ulang) urutan masuk shell auth (login/ganti
// password): lepas kelas jalan + paksa reflow supaya animasi
// mulai dari nol, lalu pasang lagi. Dipanggil hanya saat shell
// benar-benar terlihat: v2.06 begitu cek sesi memastikan belum
// login (tanpa menunggu loading apa pun), saat sesi berakhir
// kembali ke login, dan saat ganti password ditampilkan.
// Isian tetap bisa diklik selama animasi (hanya
// opacity/transform, tanpa pointer-events).
function putarAnimasiMasukAuthV204(el) {
  if (!el || !el.classList) return;
  // v2.07 — gerbang .anim-masuk-siap (opacity 0) WAJIB lepas
  // apa pun yang terjadi: galat di tengah tidak boleh
  // meninggalkan form tak terlihat selamanya.
  try {
    const kartu = el.querySelector ? el.querySelector('.kartu') : null;
    if (kartu) { kartu.classList.remove('goyang', 'tanpa-anim-masuk'); kartu.style.transform = ''; }
    // v2.15 — shell ditampilkan lagi = keadaan memuat/salah lama
    // dibersihkan (gembok tidak terkunci/merah dari sesi lalu).
    if (el.querySelectorAll) el.querySelectorAll('.field.mengunci,.field.salah').forEach(f => f.classList.remove('mengunci', 'salah'));
    el.classList.remove('anim-masuk-jalan');
    void el.offsetWidth; /* reflow: animasi berikutnya mulai dari awal */
  } catch (e) { /* lanjut ke pelepasan gerbang di bawah */ }
  el.classList.remove('anim-masuk-siap');
  el.classList.add('anim-masuk-jalan');
}
// v2.12 — boot memastikan belum login: urutan masuk diputar
// dari awal di depan mata, KECUALI pengguna sudah mengetik/
// fokus di isian selagi cek sesi berjalan (form tidak boleh
// memudar di tengah ketikan). Dulu boot hanya memutar ulang
// bila penanda sesi masih ada saat cek sesi menjawab; bila
// cek sesi menjawab sesudah batas penanda 0,8 detik (atau
// app.js sendiri lambat termuat di HP), animasi markup sudah
// bermain/habis sebelum terlihat dan form tampil diam —
// keluhan Fayhsa sesudah v2.11. Timeline yang dibekukan CSS
// selama penanda sesi (v2.12) + putar ulang di sini membuat
// urutan masuk selalu terlihat penuh sekali, tanpa timer
// atau gerbang baru yang menahan form.
function putarUlangAnimasiLoginBootV212() {
  try {
    const user = document.getElementById('lgUser');
    const pass = document.getElementById('lgPass');
    // v2.14 — yang menahan putar ulang hanya ketikan ASLI
    // pengguna (bendera beforeinput/keydown skrip inline
    // index.html) atau fokus di isian. Isi isian saja tidak
    // lagi dihitung mengetik: di HP isian NIP/password hampir
    // selalu terisi otomatis (autofill) begitu halaman dibuka,
    // dan aturan lama (value terisi = sudah mengetik) membuat
    // putar ulang boot hampir tidak pernah jalan di perangkat
    // nyata — animasi markup yang sudah lewat sebelum terlihat
    // tidak pernah diputar lagi. Autofill tidak memudar:
    // isian tetap terisi + bisa diklik selama animasi.
    const sedangMengetik = (typeof window !== 'undefined'
        && window.__monalisaLoginDiketikV214)
      || document.activeElement === user || document.activeElement === pass;
    if (sedangMengetik) return false;
    putarAnimasiMasukAuthV204(document.getElementById('loginView'));
    return true;
  } catch (e) { return false; }
}
// v2.06 — sembunyikan overlay loading setelah login: normalnya
// menunggu minimum 3,4 dtk (satu siklus animasi penuh) lalu
// memudar 650ms di atas aplikasi yang sudah siap. paksa=true
// (sesi berakhir selagi overlay tampil) hilang seketika tanpa
// minimum/fade supaya login tidak tertindih.
function hideLoadingOverlay(paksa) {
  // v2.09 — overlay yang terlihat di DOM selalu bisa dilepas
  // walau bendera mengira sudah hilang (tak sinkron sesudah
  // penjaga inline/bfcache); yang benar-benar hilang = diam.
  const ovAwal209 = document.getElementById('loadingOverlay');
  const ovTerlihat209 = ovAwal209 && !ovAwal209.classList.contains('gone'); // v2.10 elemen ada = tampil (tidak ada di markup awal)
  if (LOADING_HIDDEN && !ovTerlihat209) return;
  if (LOADING_HIDDEN && ovTerlihat209) paksa = true;
  const diam = window.matchMedia
    && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sisa = LOADING_MULAI ? LOADING_MIN_V203 - (Date.now() - LOADING_MULAI) : 0;
  if (!paksa && !diam && sisa > 0) {
    if (!LOADING_TUNDA) LOADING_TUNDA = setTimeout(() => {
      LOADING_TUNDA = null; hideLoadingOverlay();
    }, sisa);
    return;
  }
  LOADING_HIDDEN = true;
  const seqFadeV207 = ++LOADING_SEQ_V207; // v2.07
  if (LOADING_TUNDA) { clearTimeout(LOADING_TUNDA); LOADING_TUNDA = null; }
  if (LOADING_FAILSAFE) { clearTimeout(LOADING_FAILSAFE); LOADING_FAILSAFE = null; }
  try { berhentiPartikelLoading(); } catch (e) { /* v2.07 partikel gagal berhenti tidak menahan overlay */ }
  const ov = document.getElementById('loadingOverlay');
  if (!ov) return;
  try { if (ov.dataset) delete ov.dataset.sengaja; } catch (e) {}
  // v2.10 — overlay dibuang dari dokumen (bukan disembunyikan):
  // keadaan awal page (tanpa elemen loading) pulih persis.
  const buangOverlayV210 = () => {
    ov.classList.add('hide', 'gone');
    try { ov.hidden = true; if (ov.style) ov.style.display = 'none'; } catch (e) {}
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    tandaiMasukEksplisitV211(false); // v2.11 overlay selesai: penjaga aktif lagi
  };
  if (paksa) { buangOverlayV210(); return; }
  ov.classList.add('hide');
  // v2.07 — timer fade bertoken: bila overlay diputar lagi
  // dalam 650ms (login ulang cepat), fade lama tidak
  // membuang overlay baru di tengah jalan.
  setTimeout(() => { if (LOADING_HIDDEN && seqFadeV207 === LOADING_SEQ_V207) buangOverlayV210(); }, 650);
}
/* ---------- v1.90 — pan gedung login layout v8 ----------
   Persis preview v8: foto gedung (1374x656) full layar, sapuan
   mulai pas kata MIGRASI di tepi kiri layar (area di kirinya tidak
   pernah diambil) bergerak ke kanan sampai ujung kanan tulisan
   fasad di tengah layar, tahan, kembali, tahan, ulang. Kecepatan
   adaptif dari jarak sapuan TETAP CEPAT 14-32 dtk satu arah
   (kecepatan v2.02; keputusan Fayhsa 19 Des 2026 — pan TIDAK
   ikut melambat ke 26-60 dtk file preview), ayunan vertikal
   + napas zoom halus ala drone, easeInOutSine. Cahaya siang/malam
   murni CSS mengikuti toggle gelap/terang v1.88. Kontrol sapuan
   preview (Putar lagi/Pelan/Normal + label + progres) tidak
   dipasang — pan jalan otomatis kecepatan normal. Reduced-motion:
   diam di tengah sapuan. Saat login/ganti password tersembunyi
   (sudah masuk aplikasi) gambar tidak digambar ulang. */
function mulaiPanGedungLoginV190() {
  const imgs = document.querySelectorAll('.auth-v8 .gedung');
  if (!imgs.length) return;
  const IW = 1374, IH = 656; /* ukuran asli foto gedung */
  /* Tulisan fasad: MIGRASI mulai ±33,8% lebar foto, ujung kanan
     tulisan 64,5%, pita tulisan ±50,5% tinggi foto (preview v8). */
  const TULISAN = { migrasiKiri: 0.338, kanan: 0.645, tengahY: 0.505 };
  const TAHAN = 1800; /* v2.17 persis preview variatif: jeda diam di titik awal/akhir (ms) */
  const diam = window.matchMedia
    && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, limpahX = 0, limpahY = 0;
  let xMulai = 0, xSelesai = 0, yTengah = 0, durasi = 20000;
  const jepit = (v, min, maks) => Math.min(maks, Math.max(min, v));
  function ukur() {
    const vw = window.innerWidth, vh = window.innerHeight;
    /* Framing dekat preview v8: layar lebar 1,80x cover, HP
       portrait 1,22x, di antaranya diinterpolasi. */
    const aspek = vw / vh;
    const zoom = aspek >= 1.25 ? 1.80
      : (aspek <= 0.75 ? 1.22 : 1.22 + (aspek - 0.75) / 0.5 * 0.58);
    const skala = Math.max(vw / IW, vh / IH) * zoom;
    W = Math.ceil(IW * skala); H = Math.ceil(IH * skala);
    limpahX = Math.max(0, W - vw); limpahY = Math.max(0, H - vh);
    imgs.forEach(img => { img.style.width = W + 'px'; img.style.height = H + 'px'; });
    /* Awal: tepi kiri layar pas awal kata MIGRASI. Akhir: ujung
       kanan tulisan tepat di tengah layar. Dijepit agar foto
       tidak pernah lepas dari tepi layar. */
    xMulai = jepit(-TULISAN.migrasiKiri * W, -limpahX, 0);
    xSelesai = jepit(vw / 2 - TULISAN.kanan * W, -limpahX, 0);
    yTengah = jepit(vh / 2 - TULISAN.tengahY * H, -limpahY, 0);
    const jarak = Math.abs(xSelesai - xMulai);
    durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000)); // v2.17 persis mode Cepat preview variatif (14-20 dtk, di dalam paten cepat 14-32 dtk Fayhsa)
  }
  function gambar(p) { /* p: 0 = MIGRASI tepi kiri, 1 = ujung kanan tulisan di tengah */
    const e = 0.5 - 0.5 * Math.cos(Math.PI * p);
    const x = xMulai + (xSelesai - xMulai) * e;
    const ayun = Math.min(18, limpahY * 0.04);
    const y = jepit(yTengah + Math.sin(p * Math.PI * 2) * ayun, -limpahY, 0);
    const s = 1 + 0.02 * Math.sin(p * Math.PI); // v2.17 napas zoom persis preview
    const tr = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    imgs.forEach(img => { img.style.transform = tr; });
  }
  function authTerlihat() {
    return [...document.querySelectorAll('.auth-v8')]
      .some(el => !el.classList.contains('hidden'));
  }
  let fase = 'maju', mulaiFase = performance.now();
  function langkah(now) {
    if (authTerlihat()) {
      const t = now - mulaiFase;
      if (fase === 'maju') {
        const p = Math.min(1, t / durasi); gambar(p);
        if (p >= 1) { fase = 'tahanKanan'; mulaiFase = now; }
      } else if (fase === 'tahanKanan') {
        gambar(1);
        if (t >= TAHAN) { fase = 'mundur'; mulaiFase = now; }
      } else if (fase === 'mundur') {
        const q = Math.min(1, t / durasi); gambar(1 - q);
        if (q >= 1) { fase = 'tahanKiri'; mulaiFase = now; }
      } else {
        gambar(0);
        if (t >= TAHAN) { fase = 'maju'; mulaiFase = now; }
      }
    } else {
      // v2.09 — auth tersembunyi (di dalam aplikasi): jangan
      // putar rAF 60x/detik selamanya di HP; cek lagi berkala.
      mulaiFase = now; /* jeda selagi di dalam aplikasi */
      setTimeout(() => requestAnimationFrame(langkah), 500);
      return;
    }
    requestAnimationFrame(langkah);
  }
  let tunda = null;
  window.addEventListener('resize', () => {
    clearTimeout(tunda);
    tunda = setTimeout(() => { ukur(); if (diam) gambar(0.5); }, 120);
  });
  ukur();
  if (diam) { gambar(0.5); return; }
  gambar(0);
  requestAnimationFrame(langkah);
}
try { mulaiPanGedungLoginV190(); } catch (e) { /* v2.09 pan gedung gagal tidak menahan boot/login */ }

/* ---------- Init: cek sesi ---------- */
/* v2.06+v2.08 — tidak ada loading awal saat buka page: belum
   login = urutan masuk login diputar begitu cek sesi menjawab;
   sesi masih aktif = langsung masuk aplikasi TANPA overlay
   (v2.08; sebelumnya overlay ikut tampil tiap buka halaman dan
   itulah "loading awal" yang dikeluhkan Fayhsa); wajib ganti
   password = shell ganti password diputar tanpa overlay.
   Overlay beranimasi hanya sesudah aksi login eksplisit.
   Cek sesi yang menggantung >2 detik tidak menahan form login
   selamanya (failsafe di bawah). */
(async () => {
  // v1.90 — kaki kartu login/ganti password (Aplikasi Internal +
  // nama instansi + versi) final di index.html layout v8; salinan
  // .app-foot ke .login-foot v1.22 tidak dipakai lagi.
  // v1.38 — nomor versi di halaman login/ganti password, dari satu
  // sumber APP_VERSION di atas. Hanya nomor versi, tanpa detail lain.
  try {
    document.querySelectorAll('[data-app-version]').forEach(el => { el.textContent = APP_VERSION; });
  } catch (e) { /* versi tidak tampil — login tetap jalan */ }
  // v1.46 — logo instansi dari config (berkas di folder aplikasi);
  // kosong = logo bawaan tetap dipakai.
  try {
    if (INST.logo) {
      document.querySelectorAll('.auth-v8 .logo-chip img, .brand-logo img')
        .forEach(img => { img.src = INST.logo; });
    }
  } catch (e) { /* logo bawaan tetap tampil */ }
  // v2.10 — form login sudah tampil beranimasi dari markup;
  // tidak ada gerbang/timer yang menahannya. Cek sesi hanya
  // menentukan: sesi aktif = langsung aplikasi tanpa overlay
  // (form sempat disembunyikan penanda perangkat, jadi tidak
  // berkedip); belum login = form yang sudah tampil dibiarkan
  // (animasi tidak diulang di tengah pengguna mengetik),
  // kecuali form sempat disembunyikan penanda — saat itu
  // urutan masuk diputar dari awal begitu penanda dilepas.
  const seqBootV207 = AUTH_SEQ_V207; // v2.07
  try {
    const d = await api('/api/me', { timeoutMs: 10000 }); // v2.07 cek sesi tidak menggantung selamanya
    // v2.07 — selama cek sesi berjalan pengguna bisa saja sudah
    // login manual: hasil cek lama tidak menimpa ME/start()
    // kedua kalinya.
    if (seqBootV207 !== AUTH_SEQ_V207 || ME) return;
    if (!d || !d.user) throw new Error('Sesi tidak terbaca');
    ME = d.user;
    tandaiSesiMungkinAktifV210(true);
    if (ME.must_change_password) { tandaiMasukEksplisitV211(false); lepasSembunyiLoginV210(); $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); putarAnimasiMasukAuthV204($('#changePwView')); } // v2.06 tanpa loading sebelum masuk aplikasi
    else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal
  } catch (e) { /* tetap di halaman login, sudah tampil langsung */
    bersihkanOverlayAsingV211(); // v2.11 overlay asing yang muncul selagi cek sesi tidak menahan form
    if (!ME && seqBootV207 === AUTH_SEQ_V207) {
      tandaiSesiMungkinAktifV210(false);
      putarUlangAnimasiLoginBootV212(); // v2.12 urutan masuk terlihat penuh, kecuali sudah mengetik
    }
  }
})();

/* ================================================================
   v1.6 — PAS-05.OT.02.02/2026 Pedoman Pengawasan + Standar
   Bimbingan Klien Pemasyarakatan 2016
   Izin luar kota/negeri • Pengawasan 5 langkah • Penindakan
   bertingkat • Tim Pengawasan kerja sosial • Mesin tahap 1/4–3/4
   • Kelompok Layanan • Orientasi + Kartu Pembimbingan • After Care
   ================================================================ */

/* ---------- Cetak dokumen generik (kop Bapas + tabel + tanda tangan) ---------- */
// v2.08 — posisi tanda tangan Pembimbing Kemasyarakatan memakai
// spesimen Profil Saya akun yang mencetak bila ia PK (nama ikut
// tercetak); dicetak pejabat/bukan PK atau PK belum punya
// spesimen = ruang kosong + titik-titik seperti semula.
// Spesimen PK lain tidak diambil dari browser — dokumen server
// (orientasi/kartu/rekap/surat tugas) yang menempelkan spesimen
// PK terkaitnya.
function cetakV16(judul, subjudul, isiHTML) {
  const sayaPk = ME && ME.peran === 'PK';
  const ttdPkHTML = sayaPk && ME.spesimen_ttd_url
    ? `<img src="${esc(ME.spesimen_ttd_url)}" alt="Tanda tangan ${esc(ME.nama || 'PK')}" style="max-width:190px;max-height:72px;display:block;margin:2px auto">(${esc(ME.nama || '........................')})`
    : '<br><br><br><br>(........................)';
  let el = document.getElementById('v16Print');
  if (!el) { el = document.createElement('div'); el.id = 'v16Print'; el.className = 'print-only'; document.body.appendChild(el); }
  el.innerHTML = `<p style="text-align:center;margin-bottom:0"><b>${esc(INST.nama_panjang.toUpperCase())}</b></p>
  <p style="text-align:center;margin-top:0" class="muted">${esc(INST.alamat_surat_tugas)} • Direktorat Jenderal Pemasyarakatan</p>
  <hr>
  <h2 style="text-align:center">${esc(judul)}</h2>
  ${subjudul ? `<p style="text-align:center" class="muted">${esc(subjudul)}</p>` : ''}
  ${isiHTML}
  <br><br>
  <table style="width:100%;text-align:center"><tr>
    <td>${esc(INST.kota)}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br><b>Pembimbing Kemasyarakatan</b>${ttdPkHTML}</td>
    <td><br><b>Mengetahui,<br>Kepala ${esc(INST.nama)}</b><br><br><br><br>(........................)</td>
  </tr></table>
  `;
  cetakDokumenHTML(el.innerHTML, judul);
}
function kopKlienHTML(k, opsi) {
  const tabel = `<table class="print-table"><tbody>
    <tr><td>Nama klien</td><td><b>${esc(k.nama || '-')}</b></td></tr>
    <tr><td>Nomor Registrasi</td><td><b>${esc(noRegTampil(k) || '-')}</b></td></tr>
    <tr><td>Tempat / Tanggal Lahir</td><td>${esc(k.tempat_lahir || '-')} / ${fmtTgl(k.tgl_lahir)}</td></tr>
    <tr><td>Alamat</td><td>${esc(k.alamat || '-')}</td></tr>
    <tr><td>Program</td><td>${esc(programLabel(k.jenis_program))}${(!k.keaktifan || k.keaktifan === 'aktif') ? ` • Periode ${fmtTgl(k.tgl_mulai)} s.d. ${fmtTgl(k.tgl_akhir)}` : ''}</td></tr>
  </tbody></table>`;
  // v2.24 — foto hanya dokumen laporan klien (opt-in); surat
  // resmi (pemanggilan/izin/BAP/penghentian) tetap tanpa foto.
  return opsi && opsi.foto
    ? `<div class="print-klien-kepala">${fotoKlienCetakHTML(k)}<div class="print-klien-judul">${tabel}</div></div>`
    : tabel;
}
const IZIN_JENIS_LABEL = { LUAR_KOTA: 'Izin ke Luar Kota', LUAR_NEGERI: 'Izin ke Luar Negeri' };
const IZIN_STEP_LABEL_FE = { DIAJUKAN: 'Permohonan diajukan', VERIFIKASI_PK: 'Verifikasi PK', REKOMENDASI_KEJAKSAAN: 'Rekomendasi Kejaksaan Negeri', TPP_BAPAS: 'Sidang TPP Bapas', KANWIL_VERIFIKASI: 'Verifikasi Kanwil', TPP_KANWIL: 'Sidang TPP Kanwil', DITJENPAS_VERIFIKASI: 'Verifikasi Ditjenpas', IMIGRASI_BEBAS_CEKAL: 'Bebas cekal (Imigrasi)', TPP_PUSAT: 'Sidang TPP Pusat', PERSETUJUAN_MENTERI: 'Persetujuan Menteri', DISETUJUI: 'Disetujui Kepala Bapas', SK_DITERBITKAN: 'SK Izin diterbitkan', DITERBITKAN_DIRJENPAS: 'Surat izin diterbitkan Dirjenpas', BERJALAN: 'Izin berjalan', SELESAI: 'Selesai', DITOLAK: 'Ditolak', DIBATALKAN: 'Dibatalkan/dicabut' };

/* ---------- Dashboard v1.6 ---------- */
/* ---------- v1.20: Dashboard sadar peran ---------- */
// Kartu ringkas "Perlu perhatian saya" untuk PK — hanya 3 angka yang
// sudah difilter server ke caseload PK itu (bukan angka global). Kartu
// Pengawasan & Izin lengkap (v1.6) disembunyikan untuk PK supaya Beranda
// tidak numpuk; peringatan rasio beban kasus PK (global, semua PK) juga hanya
// untuk Kepala/Admin TU — lihat opts.beban di dashboardV16HTML.
function dashboardPerhatianSayaHTML(d) {
  return `<div class="card attention-card anim-in-2"><div class="card-head"><div><h3>Perlu perhatian saya</h3><p class="muted" style="margin:0">Hanya dari beban kasus Anda — klik untuk membuka menunya.</p></div></div>
  <div class="grid" style="margin-top:6px">
    <div class="stat accent-amber"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmasMenungguAnev || 0}">0</b><span>Litmas menunggu Anev</span><div class="stat-sub"><button class="linklike" onclick="show('anev')">Buka Anev →</button></div></div>
    <div class="stat accent-red"><div class="stat-icon">${ico('gavel', 20)}</div><b data-count="${d.sidangMenungguFinalisasi || 0}">0</b><span>Laporan menunggu pengiriman Srikandi</span><div class="stat-sub"><button class="linklike" onclick="show('tugas-saya')">Buka Tugas Saya →</button></div></div>
    <div class="stat accent-amber"><div class="stat-icon">${ico('clock', 20)}</div><b data-count="${d.transisiJatuhTempo || 0}">0</b><span>Transisi tahap jatuh tempo</span><div class="stat-sub"><button class="linklike" onclick="show('tahap')">Re-assessment →</button></div></div>
  </div></div>`;
}
// Pintasan ke Peta Sebaran Klien — tampil di Beranda semua peran yang
// boleh melihat menu Klien (angka peta tetap difilter server per peran).
function dashboardPetaHTML() {
  if (hakLihat('klien') === false) return '';
  return `<div class="card anim-in-2"><div class="card-head"><div><h3>🗺 Peta Sebaran Klien</h3><p class="muted" style="margin:0">Klien aktif per wilayah (agregat). Klik wilayah untuk rincian.</p></div><button class="gold sm" onclick="show('peta')">Buka Peta →</button></div></div>`;
}
function dashboardV16HTML(d, opts) {
  // opts.beban === false → sembunyikan peringatan rasio beban kasus PK (angka
  // global, bukan per seksi) — dipakai untuk Kasi/Kasubsi.
  const beban = (opts && opts.beban === false) ? [] : (d.bebanPKLebih || []);
  return `<div class="card attention-card anim-in-2"><div class="card-head"><div><h3>Pengawasan &amp; Izin (PAS-05/2026)</h3><p class="muted" style="margin:0">Ringkasan modul v1.6 — klik untuk membuka menunya.</p></div></div>
  <div class="grid" style="margin-top:6px">
    <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.izinAktif || 0}">0</b><span>Izin aktif</span><div class="stat-sub"><button class="linklike" onclick="show('izin')">Lihat izin →</button></div></div>
    <div class="stat accent-green"><div class="stat-icon">${ico('shield', 20)}</div><b data-count="${d.pengawasanAktif || 0}">0</b><span>Pengawasan aktif</span><div class="stat-sub"><button class="linklike" onclick="show('pengawasan')">Lihat pengawasan →</button></div></div>
    <div class="stat accent-amber"><div class="stat-icon">${ico('clock', 20)}</div><b data-count="${d.transisiJatuhTempo || 0}">0</b><span>Transisi tahap jatuh tempo</span><div class="stat-sub"><button class="linklike" onclick="show('tahap')">Re-assessment →</button></div></div>
    <div class="stat accent-red"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${d.verifikasiPencabutan || 0}">0</b><span>Usulan pencabutan belum terverifikasi</span><div class="stat-sub">Verifikasi maks 7 hari kerja • <button class="linklike" onclick="show('pelanggaran')">Buka →</button></div></div>
    <div class="stat accent-amber"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${d.litmasMenungguAnev || 0}">0</b><span>Litmas menunggu Anev</span><div class="stat-sub">Periksa dulu sebelum Sidang TPP • <button class="linklike" onclick="show('anev')">Buka Anev →</button></div></div>
    <div class="stat accent-red"><div class="stat-icon">${ico('gavel', 20)}</div><b data-count="${d.sidangMenungguFinalisasi || 0}">0</b><span>Laporan menunggu pengiriman Srikandi</span><div class="stat-sub">Menunggu unggah laporan bertandatangan di Tugas Saya PK • <button class="linklike" onclick="show('sidang', 'jadwal')">Buka Sidang →</button></div></div>
  </div>
  ${beban.length ? `<div class="notice" style="margin-top:12px"><b>⚠ Rasio beban kasus PK 1:10 (Standar Bimbingan 2016):</b> ${beban.map(p => esc(p.nama) + ' (' + p.jumlah + ' klien Aktif Bimbingan)').join(', ')} — peringatan, bukan pembatas keras.</div>` : ''}</div>`;
}

/* ---------- v1.11: Alur Otomatis + Monitoring ---------- */
// v1.61 — 9 tahap Monitoring yang seragam (pipeline, grafik, Daftar
// Alur Kasus, langkah alur): urutan dan label persis permintaan
// Fayhsa. Tahap lama dipetakan ke 9 tahap ini dengan pemetaan yang
// sama seperti server.
const ALUR_TAHAP_LIST = ['USULAN_MASUK', 'REGISTRASI', 'PELAKSANAAN', 'LITMAS_SELESAI', 'ANEV', 'ANTRIAN_TPP', 'SIDANG_TPP', 'FINALISASI', 'SELESAI'];
const ALUR_TAHAP_LABEL_FE = { USULAN_MASUK: 'Usulan Masuk', REGISTRASI: 'Registrasi', PELAKSANAAN: 'Pelaksanaan PK', LITMAS_SELESAI: 'Litmas Selesai Draft', ANEV: 'Anev', ANTRIAN_TPP: 'Antrean Sidang TPP', SIDANG_TPP: 'Sidang TPP', FINALISASI: 'Litmas Final Pengiriman Srikandi', SELESAI: 'Alur Selesai', DITOLAK: 'Ditolak' };
const PETA_TAHAP_MONITORING_FE = { USULAN_MASUK: 'USULAN_MASUK', REGISTRASI: 'REGISTRASI', PENJAMIN: 'REGISTRASI', LAYANAN: 'PELAKSANAAN', SURAT_TUGAS: 'PELAKSANAAN', PELAKSANAAN: 'PELAKSANAAN', LITMAS_SELESAI: 'LITMAS_SELESAI', ANEV: 'ANEV', PERLU_PERBAIKAN: 'ANEV', ANTRIAN_TPP: 'ANTRIAN_TPP', SIDANG_TPP: 'SIDANG_TPP', FINALISASI: 'FINALISASI', SELESAI: 'SELESAI' };
function tahapMonitoringFE(tahap) { return PETA_TAHAP_MONITORING_FE[tahap] || tahap; }
const JABATAN_LABEL_FE = { PK_PERTAMA: 'Pembimbing Kemasyarakatan Ahli Pertama', PK_MUDA: 'Pembimbing Kemasyarakatan Ahli Muda', PK_MADYA: 'Pembimbing Kemasyarakatan Ahli Madya', PK_UTAMA: 'Pembimbing Kemasyarakatan Ahli Utama' }; // v1.71 jenjang lengkap
function alurTahapBadge(tahap) {
  if (tahap === 'DITOLAK') return '<span class="badge danger">Ditolak</span>';
  const mon = tahapMonitoringFE(tahap); // v1.61 label 9 tahap Monitoring
  if (mon === 'SELESAI') return '<span class="badge">Alur Selesai ✓</span>';
  if (['ANTRIAN_TPP', 'SIDANG_TPP', 'FINALISASI'].includes(mon)) return `<span class="badge gold">${esc(ALUR_TAHAP_LABEL_FE[mon] || mon)}</span>`;
  if (['LITMAS_SELESAI', 'ANEV'].includes(mon)) return `<span class="badge warn">${esc(ALUR_TAHAP_LABEL_FE[mon] || mon)}</span>`;
  if (mon === 'PELAKSANAAN') return `<span class="badge info">${esc(ALUR_TAHAP_LABEL_FE[mon] || mon)}</span>`;
  return `<span class="badge slate">${esc(ALUR_TAHAP_LABEL_FE[mon] || mon)}</span>`;
}
function alurEventIcon(jenis) {
  return { USULAN: '📥', REGISTRASI: '📋', PENJAMIN: '👤', LAYANAN: '📌', SURAT_TUGAS: '✉️', MULAI_KERJA: '▶️', BUKTI_DOKUMEN: '📎', CATATAN_KEMAJUAN: '📝', LITMAS_DIKIRIM: '📄', ANEV_DITUGASKAN: '🔍', ANEV_HASIL: '✅', ANTRIAN_TPP: '⏳', SIDANG_DIJADWALKAN: '⚖️', SIDANG_HASIL: '⚖️', FINALISASI: '📤', SELESAI: '🎉', DITOLAK: '✖️' }[jenis] || '•';
}
/* ---------- v1.18 — Grafik Monitoring (Chart.js lokal) ---------- */
// Chart.js v4.4.7 UMD (window.Chart). Semua grafik memakai respons
// GET /api/monitoring yang sudah ada — tanpa endpoint baru.
// v1.61 — batang + donat memakai array pipeline 9 tahap yang sama.
// Instance lama selalu dihancurkan dulu supaya "Muat ulang" tidak
// menumpuk instance / bocor memori.
let MON_CHARTS = [];
const MON_PALETTE = ['#0B1F3A', '#C9A227', '#0E9F6E', '#0284C7', '#7C3AED', '#D97706', '#DC2626', '#64748B'];
function hancurkanGrafikMonitoring() { MON_CHARTS.forEach(c => { try { c.destroy(); } catch (e) {} }); MON_CHARTS = []; }
function tampilkanGrafikKosong(canvasId, emptyId, kosong) {
  const cv = document.getElementById(canvasId), em = document.getElementById(emptyId);
  if (cv) cv.style.display = kosong ? 'none' : '';
  if (em) em.classList.toggle('hidden', !kosong);
  // v2.05 — skeleton grafik section ini hilang begitu grafik
  // digambar / dinyatakan kosong, di frame yang sama.
  const lapis = cv && cv.parentElement
    ? cv.parentElement.querySelector('.skel-grafik-lapis') : null;
  if (lapis) lapis.remove();
}
// v1.61 — grafik memakai array pipeline yang SAMA dengan pipeline
// per tahap di atasnya (satu respons /api/monitoring, diteruskan
// apa adanya): tanpa memuat ulang data, tanpa hitung ulang.
// v1.89 — library grafik dimuat malas saat Monitoring pertama
// dibuka (pola Leaflet peta), bukan di halaman awal: Beranda/login
// tidak lagi mengunduh + mem-parse ±206 KB yang hanya dipakai
// grafik Monitoring. Gagal muat = pesan kosong existing di bawah.
let _chartJanji189 = null;
function muatChart189() {
  if (typeof Chart !== 'undefined') return Promise.resolve(true);
  if (!_chartJanji189) {
    _chartJanji189 = new Promise(res => {
      const sc = document.createElement('script');
      sc.src = 'vendor/chart.umd.min.js';
      sc.onload = () => res(typeof Chart !== 'undefined');
      sc.onerror = () => { _chartJanji189 = null; res(false); };
      document.head.appendChild(sc);
    });
  }
  return _chartJanji189;
}
function renderMonitoringCharts(m, pipeline) {
  hancurkanGrafikMonitoring();
  if (typeof Chart === 'undefined') {
    // Muat dulu; gambar ulang hanya bila kanvas Monitoring ini
    // masih di dokumen (pengguna belum pindah menu).
    muatChart189().then(ok => {
      if (ok && document.getElementById('chTahap')) renderMonitoringCharts(m, pipeline);
      else if (!ok) renderMonitoringChartsGagal189();
    });
    return;
  }
  renderMonitoringChartsIsi189(m, pipeline);
}
function renderMonitoringChartsGagal189() {
  document.querySelectorAll('.skel-grafik-lapis').forEach(el => el.remove()); // v2.05
  ['chTahapEmpty', 'chPKEmpty', 'chDonatEmpty'].forEach(id => { const el = document.getElementById(id); if (el) { el.classList.remove('hidden'); el.textContent = 'Grafik tidak tersedia — library grafik gagal dimuat. Tabel di bawah tetap bisa dipakai.'; } });
}
function renderMonitoringChartsIsi189(m, pipeline) {
  Chart.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  Chart.defaults.font.size = 12;
  Chart.defaults.color = temaAktif() === 'gelap' ? '#9FB0C6' : '#64748D';
  const gridTema = temaAktif() === 'gelap' ? '#243A5C' : '#E3E8EE';
  const perTahap = pipeline || [];
  const totalTahap = perTahap.reduce((s, p) => s + (p.jumlah || 0), 0);
  // (a) Batang kasus per tahap (horizontal — label tahap panjang).
  tampilkanGrafikKosong('chTahap', 'chTahapEmpty', totalTahap === 0);
  if (totalTahap > 0) {
    try {
      MON_CHARTS.push(new Chart(document.getElementById('chTahap'), {
        type: 'bar',
        data: { labels: perTahap.map(p => p.label), datasets: [{ data: perTahap.map(p => p.jumlah), backgroundColor: perTahap.map((_, i) => MON_PALETTE[i % MON_PALETTE.length]), borderRadius: 6 }] },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.parsed.x + ' kasus' } } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridTema } }, y: { grid: { color: gridTema } } } }
      }));
    } catch (e) { tampilkanGrafikKosong('chTahap', 'chTahapEmpty', true); document.getElementById('chTahapEmpty').textContent = 'Grafik kasus per tahap gagal dimuat — tabel pipeline di atas tetap bisa dipakai.'; }
  }
  // (b) Batang beban per PK — kolom `aktif`.
  const perPK = m.perPK || [];
  const totalAktif = perPK.reduce((s, p) => s + (p.aktif || 0), 0);
  tampilkanGrafikKosong('chPK', 'chPKEmpty', perPK.length === 0 || totalAktif === 0);
  if (perPK.length && totalAktif > 0) {
    try {
      MON_CHARTS.push(new Chart(document.getElementById('chPK'), {
        type: 'bar',
        data: { labels: perPK.map(p => p.nama), datasets: [{ data: perPK.map(p => p.aktif), backgroundColor: temaAktif() === 'gelap' ? '#7FA8D9' : '#0B1F3A', borderColor: '#C9A227', borderWidth: 1, borderRadius: 6 }] },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.parsed.x + ' alur aktif' } } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridTema } }, y: { grid: { color: gridTema } } } }
      }));
    } catch (e) { tampilkanGrafikKosong('chPK', 'chPKEmpty', true); document.getElementById('chPKEmpty').textContent = 'Grafik beban per PK gagal dimuat — tabel beban per PK di bawah tetap bisa dipakai.'; }
  }
  // (c) Donat distribusi tahap — hanya tahap yang punya alur berjalan.
  const isi = perTahap.filter(p => (p.jumlah || 0) > 0);
  tampilkanGrafikKosong('chDonat', 'chDonatEmpty', isi.length === 0);
  if (isi.length) {
    try {
      MON_CHARTS.push(new Chart(document.getElementById('chDonat'), {
        type: 'doughnut',
        data: { labels: isi.map(p => p.label), datasets: [{ data: isi.map(p => p.jumlah), backgroundColor: isi.map((_, i) => MON_PALETTE[i % MON_PALETTE.length]), borderWidth: 2, borderColor: temaAktif() === 'gelap' ? '#12233C' : '#fff' }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '55%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10, color: temaAktif() === 'gelap' ? '#C9D6E8' : '#64748D' } }, tooltip: { callbacks: { label: c => ' ' + c.label + ': ' + c.parsed + ' alur (' + Math.round(c.parsed / totalTahap * 100) + '%)' } } } }
      }));
    } catch (e) { tampilkanGrafikKosong('chDonat', 'chDonatEmpty', true); document.getElementById('chDonatEmpty').textContent = 'Grafik distribusi tahap gagal dimuat — tabel pipeline di atas tetap bisa dipakai.'; }
  }
}
let MON = { q: '', tahap: '', page: 1 };
async function renderMonitoring(v) {
  const mySeq = Number(v.dataset.navSeq || 0); // v1.20.3 — token navigasi dari show().
  let m;
  try { m = await api('/api/monitoring'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat monitoring: ${esc(e.message)}</div>`; return; }
  const pipeline = m.perTahap || []; // v1.61 satu sumber: pipeline + grafik
  const maxTahap = Math.max(1, ...pipeline.map(p => p.jumlah));
  const perhatian = m.butuhPerhatian || [];
  MON = { q: '', tahap: '', page: 1 };
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Monitoring</h2><p class="muted" style="margin:0">Layanan bertugas yang berjalan.${ME.peran === 'PK' ? ' Beban kasus Anda sendiri.' : ''}</p></div>
    <div class="btn-row"><button class="ghost" onclick="show('monitoring')">↻ Muat ulang</button></div></div>
    <div class="grid" style="margin-top:12px">
      <div class="stat accent-green"><div class="stat-icon">${ico('check', 20)}</div><b data-count="${m.selesaiBulanIni || 0}">0</b><span>Alur selesai bulan ini</span><div class="stat-sub">Usulan → selesai penuh</div></div>
      <div class="stat ${perhatian.length ? 'accent-red' : 'accent-green'}"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${perhatian.length}">0</b><span>Alur butuh perhatian</span><div class="stat-sub">${perhatian.length ? 'Tenggat lewat / anev belum ditugaskan / antrean lama' : 'Tidak ada alur yang bermasalah'}</div></div>
    </div>
  </div>
  <div class="card anim-in-2"><h3>Pipeline Alur Litmas</h3>
    ${pipeline.map(p => `<div style="display:flex;align-items:center;gap:10px;margin:7px 0"><span style="width:190px" class="small">${esc(p.label)}</span><div class="progress" style="flex:1"><i style="width:${Math.round(p.jumlah / maxTahap * 100)}%"></i></div><b style="width:44px;text-align:right">${p.jumlah}</b></div>`).join('')}
  </div>
  <div class="card anim-in-2"><h3>Grafik Monitoring</h3>
    <div class="charts-grid">
      <div class="chart-box"><h4>Kasus per tahap</h4><div class="chart-canvas-wrap tall"><canvas id="chTahap" aria-label="Grafik batang kasus per tahap"></canvas><div class="skel-grafik-lapis" data-skeleton-section="grafik" role="status" aria-label="Memuat">${skeletonSection('grafik')}</div></div><p class="muted chart-empty hidden" id="chTahapEmpty">Belum ada alur yang berjalan — grafik muncul begitu ada kasus masuk.</p></div>
      <div class="chart-box"><h4>Distribusi tahap</h4><div class="chart-canvas-wrap"><canvas id="chDonat" aria-label="Grafik donat distribusi tahap"></canvas><div class="skel-grafik-lapis" data-skeleton-section="grafik" role="status" aria-label="Memuat">${skeletonSection('grafik')}</div></div><p class="muted chart-empty hidden" id="chDonatEmpty">Belum ada alur yang berjalan — grafik muncul begitu ada kasus masuk.</p></div>
      <div class="chart-box wide"><h4>Beban per PK — alur aktif</h4><div class="chart-canvas-wrap"><canvas id="chPK" aria-label="Grafik batang beban per PK"></canvas><div class="skel-grafik-lapis" data-skeleton-section="grafik" role="status" aria-label="Memuat">${skeletonSection('grafik')}</div></div><p class="muted chart-empty hidden" id="chPKEmpty">Belum ada PK dengan alur aktif — grafik muncul begitu ada kasus ditugaskan.</p></div>
    </div>
  </div>
  <div class="card anim-in-3"><h3>Alur butuh perhatian</h3>
    ${perhatian.length ? perhatian.map(p => `<div class="list-row clickable" onclick="show('alur',${p.alur_id})"><div class="grow"><b>${esc(p.klien_nama || '—')}</b> <span class="muted">• ${esc(noRegTampil(p))}</span><div class="meta">${esc(p.pesan)} — sejak ${fmtTgl(p.sejak)}</div></div><span class="badge danger">Perhatian</span></div>`).join('') : emptyState('✅', 'Tidak ada alur bermasalah', 'Semua alur berjalan sesuai tenggat.')}
  </div>
  <div class="card anim-in-4"><div class="card-head"><div><h3>Progress Anev</h3><p class="muted" style="margin:0">${modeSimulasi() ? 'Semua tahun (Mode Simulasi)' : 'Episode tugas aktif semua tahun'} — pemeriksa Ahli Muda/Madya.</p></div><button class="gold sm" onclick="show('anev')">Buka Anev →</button></div>
    ${m.anevRingkasan ? `<div class="grid-2">${(m.anevRingkasan.perKategori || []).map(k => `<div style="background:var(--canvas-soft);border-radius:12px;padding:12px 14px"><span class="badge ${k.kategori === 'Anak' ? 'violet' : 'info'}">${esc(k.kategori)}</span>
      <div class="small" style="margin-top:8px">Menunggu pemeriksa: <b>${k.menungguPemeriksa}</b> • Diperiksa: <b>${k.diperiksa}</b> • Perlu perbaikan: <b>${k.perluPerbaikan}</b></div>
      <div class="small">Putusan bulan ini — Layak Sidang: <b>${k.lolosBulanIni}</b> • Perlu perbaikan: <b>${k.perluPerbaikanBulanIni}</b>${k.menungguTerlamaSejak ? ` • Menunggu terlama sejak ${fmtTgl(k.menungguTerlamaSejak)}` : ''}</div></div>`).join('')}</div>
    ${(m.anevRingkasan.bebanPemeriksa || []).length ? `<p class="small" style="margin:12px 0 0"><b>Beban pemeriksa:</b> ${m.anevRingkasan.bebanPemeriksa.map(x => `${esc(x.nama)} (${esc(x.jabatan_label || '')}) <b>${x.penugasanAktif}</b>`).join(' • ')}</p>` : ''}` : ''}
  </div>
  <div class="card anim-in-4"><h3>Beban per PK</h3>
    ${(m.perPK || []).length ? `<div class="table-wrap"><table><thead><tr><th>PK</th><th>Alur aktif</th><th>Litmas ≤7 hari</th><th>Litmas lewat</th><th>Menunggu anev</th><th>Diperiksa</th><th>Perlu perbaikan</th><th>Layak Sidang bln ini</th><th>Memeriksa</th><th>Menunggu sidang</th><th>Selesai bln ini</th></tr></thead><tbody>
    ${(m.perPK || []).map(p => `<tr><td><b>${esc(p.nama)}</b><br><span class="muted small">${esc(seksiLabel(p.seksi))} • ${esc(p.jabatan_label)}${p.adalah_pemeriksa_anev ? ' • Pemeriksa anev' : ''}</span></td><td><b>${p.aktif}</b></td><td>${p.litmasTenggat}</td><td>${p.litmasLewat ? `<span class="badge danger">${p.litmasLewat}</span>` : '0'}</td><td>${p.menungguAnev}</td><td>${p.anevDiperiksa || 0}</td><td>${p.anevPerluPerbaikan ? `<span class="badge danger">${p.anevPerluPerbaikan}</span>` : '0'}</td><td>${p.anevLolosBulanIni || 0}</td><td>${p.anevMemeriksa || 0}</td><td>${p.menungguSidang}</td><td>${p.selesaiBulan}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="muted">Belum ada PK aktif.</p>'}
  </div>
  <div class="card anim-in-5"><div class="card-head"><div><h3>Layanan Terpantau</h3></div>
    ${m.layanan ? `<span class="chip">${m.layanan.ringkasan.total} layanan • ${m.layanan.ringkasan.berjalan} berjalan • ${m.layanan.ringkasan.menunggu} menunggu pelaksanaan • ${m.layanan.ringkasan.selesai} selesai</span>` : ''}</div>
    ${(m.layanan && m.layanan.daftar.length) ? `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Layanan</th><th>PK</th><th>Mulai</th><th>Status layanan</th><th>Rincian aktivitas</th></tr></thead><tbody>
    ${m.layanan.daftar.map(d => `<tr><td><button class="linklike" onclick="show('profil',${d.klien_id})"><b>${esc(d.klien_nama || '-')}</b></button><br><span class="muted small">${esc(noRegTampil(d) || '')}</span> ${kategoriBadge(d.kategori)}</td>
    <td><b>${esc(d.jenis_layanan || '-')}</b><br><span class="muted small">${esc(programLabel(d.program))}</span></td>
    <td>${esc(d.pk_nama || '-')}</td><td>${fmtTgl(d.tgl_mulai)}</td>
    <td><span class="badge ${d.status_layanan === 'Selesai' ? 'slate' : d.status_layanan === 'Berjalan' ? '' : 'warn'}">${esc(d.status_layanan)}</span></td>
    <td class="small">${esc(d.rincian || '-')}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="muted">Belum ada layanan bertugas yang terpantau. Layanan tampil di sini sesudah PK ditunjuk.</p>'}
  </div>
  <div class="card anim-in-5"><div class="card-head"><div><h3>Daftar Alur Kasus</h3></div></div>
    <div class="toolbar">
      <div class="search"><input id="monQ" placeholder="Cari nama klien / no registrasi…" oninput="MON.q=this.value; debounced('mon', ()=>{MON.page=1; loadMonitoringList();})"></div>
      <select onchange="MON.tahap=this.value; MON.page=1; loadMonitoringList()"><option value="">Semua langkah</option>${ALUR_TAHAP_LIST.map(t => `<option value="${t}">${ALUR_TAHAP_LABEL_FE[t]}</option>`).join('')}</select>
    </div>
    <div id="monList">${skeletonSection('tabel')}</div>
  </div>`;
  if (mySeq !== NAV_SEQ) return; // v1.20.3 — basi: jangan buat Chart di kanvas tampilan lain.
  if (bisaRegistrasi() || can(['ADMIN_TU'])) {
    const wadah = document.createElement('div');
    wadah.id = 'pengingatGagalCard';
    wadah.innerHTML = skeletonSection('daftar'); // v2.05
    v.appendChild(wadah);
    loadPengingatGagal();
  }
  renderMonitoringCharts(m, pipeline); // v1.61 — grafik dari array pipeline yang sama, tanpa muat ulang.
  loadMonitoringList();
  animateCounters(v);
}
async function loadMonitoringList() {
  const el = $('#monList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(MON.page), limit: '20', terdaftar: '1' }); // v1.56 sinkron tugas
  if (MON.q) qs.set('q', MON.q);
  if (MON.tahap) qs.set('tahap', MON.tahap);
  try {
    const d = await api('/api/alur?' + qs.toString());
    const pg = pagedRows(d);
    MON.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('📋', 'Tidak ada alur yang cocok', 'Coba ubah kata kunci atau hapus filter tahap.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Usulan</th><th>Tahap</th><th>PK</th><th>Surat Tugas</th><th>Tenggat Litmas</th></tr></thead><tbody>
    ${pg.rows.map(a => `<tr class="clickable" onclick="show('alur',${a.id})"><td><b>${esc(a.klien_nama || '—')}</b><br><span class="muted small">${esc(noRegTampil(a))}</span></td><td>${esc(a.jenis_usulan || '')}${a.litmas_no ? `<br><span class="muted small">${esc(a.litmas_no)}</span>` : ''}</td><td>${alurTahapBadge(a.tahap_monitoring || a.tahap)}</td><td>${esc(a.pk_nama || '-')}</td><td>${a.surat_tugas ? esc(a.surat_tugas.nomor) : '—'}${a.litmas_id ? `<br>${sprintButtonsHTML(a.litmas_id, a.sprint, true)}` : ''}</td><td>${a.litmas_deadline ? fmtTgl(a.litmas_deadline) + ((a.tahap_monitoring || a.tahap) === 'SELESAI' ? '' : ' ' + urgencyBadge(a.litmas_deadline)) : '—'}</td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'mon')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat alur: ${esc(e.message)}</div>`; }
}
/* ---------- v1.31 — Menu Anev ---------- */
let ANEV = { tab: '', q: '', status: '', kategori: '', data: null };
function anevStatusBadge(r) {
  if (r.status_anev === 'LOLOS') return '<span class="badge">Layak Sidang ✓</span>';
  if (r.status_anev === 'PERLU_PERBAIKAN') return '<span class="badge danger">Perlu Perbaikan Litmas</span>';
  if (r.status_anev === 'DIPERIKSA') return '<span class="badge info">Diperiksa</span>';
  if (r.status_anev === 'MENUNGGU_DITERIMA') return '<span class="badge warn">Menunggu diterima</span>';
  return '<span class="badge warn">Menunggu pemeriksa</span>';
}
async function renderAnev(v) {
  let d;
  try { d = await api('/api/anev/antrean'); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat antrean Anev: ${esc(e.message)}</div>`; return; }
  // v1.76 — riwayat tindakan pemeriksa (scope server); gagal muat
  // tidak menggagalkan antrean, tab Riwayat tampil kosong jujur.
  try { d.riwayat = (await api('/api/anev/riwayat')).riwayat || []; } catch (e) { d.riwayat = []; }
  ANEV.data = d;
  const pool = !!d.adalah_pemeriksa_pool;
  const pejabatBaca = ME.peran !== 'PK';
  const tabs = [];
  if (pool) tabs.push(['ditugaskanSaya', 'Ditugaskan ke saya'], ['menungguPemeriksa', 'Menunggu pemeriksa']);
  if (ME.peran === 'PK') tabs.push(['litmasSaya', 'Litmas saya']);
  if (pejabatBaca) tabs.push(['semua', 'Semua antrean']);
  if (pool || pejabatBaca) tabs.push(['riwayat', 'Riwayat Anev']);
  if (!tabs.some(([t]) => t === ANEV.tab)) ANEV.tab = tabs.length ? tabs[0][0] : 'semua';
  const judulTab = { ditugaskanSaya: 'Ditugaskan ke saya', menungguPemeriksa: 'Menunggu pemeriksa', litmasSaya: 'Litmas saya', semua: 'Semua antrean', riwayat: 'Riwayat Anev' };
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Anev — Pemeriksaan Litmas</h2>
    <p class="muted" style="margin:0">${pool ? 'Anda pemeriksa anev — putusan mutlak pemeriksa.' : ME.peran === 'PK' ? 'Pilih pemeriksa Ahli Muda/Madya; revisi ke pemeriksa yang sama.' : 'Pantau progres anev (baca saja).'} ${modeSimulasi() ? 'Mode Simulasi: semua tahun.' : 'Episode tugas aktif semua tahun wajib anev; historis pasif dianggap lulus.'}</p></div>
    <div class="btn-row"><button class="ghost" onclick="cetakDariElemen('anevPrint', 'Antrean Anev')">🖨 Cetak</button><button class="ghost" onclick="show('anev')">↻ Muat ulang</button></div></div>
    <div class="tabs noprint" role="tablist" style="margin-top:12px">${tabs.map(([t, l]) => `<button type="button" role="tab" class="${ANEV.tab === t ? 'active' : ''}" onclick="ANEV.tab='${t}'; renderAnev(document.getElementById('appView'))">${l} <span class="tab-count">(${t === 'riwayat' ? (d.riwayat || []).length : (d.hitungan || {})[t] || 0})</span></button>`).join('')}</div>
    <div class="toolbar">
      <div class="search"><input id="anevQ" placeholder="Cari nama klien / no registrasi / no permintaan / penulis…" value="${esc(ANEV.q)}" oninput="ANEV.q=this.value; debounced('anev', loadAnevList)"></div>
      <select onchange="ANEV.status=this.value; loadAnevList()"><option value="">Semua status anev</option>${[['MENUNGGU_PEMERIKSA', 'Menunggu pemeriksa'], ['MENUNGGU_DITERIMA', 'Menunggu diterima'], ['DIPERIKSA', 'Diperiksa'], ['PERLU_PERBAIKAN', 'Perlu Perbaikan Litmas'], ['LOLOS', 'Layak Sidang']].map(([val, lab]) => `<option value="${val}" ${ANEV.status === val ? 'selected' : ''}>${lab}</option>`).join('')}</select>
      <select onchange="ANEV.kategori=this.value; loadAnevList()"><option value="">Dewasa &amp; Anak</option><option ${ANEV.kategori === 'Dewasa' ? 'selected' : ''}>Dewasa</option><option ${ANEV.kategori === 'Anak' ? 'selected' : ''}>Anak</option></select>
    </div>
    <div id="anevList"></div>
  </div>
  <div class="print-only" id="anevPrint"></div>`;
  loadAnevList();
  refreshAnevBadge();
}
function loadAnevList() {
  const el = document.getElementById('anevList');
  if (!el || !ANEV.data) return;
  if (ANEV.tab === 'riwayat') { loadRiwayatAnevList(el); return; }
  const q = ANEV.q.trim().toLowerCase();
  const rows = (ANEV.data[ANEV.tab] || []).filter(r =>
    (!ANEV.status || r.status_anev === ANEV.status)
    && (!ANEV.kategori || r.kategori === ANEV.kategori)
    && (!q || [r.klien_nama, r.no_registrasi, r.no_register_lama, noRegTampil(r), r.no_permintaan, r.penulis_nama, r.pemeriksa_nama].some(x => String(x || '').toLowerCase().includes(q))));
  if (!rows.length) {
    el.innerHTML = emptyState('✅', 'Antrean kosong', ANEV.tab === 'semua' ? modeSimulasi() ? 'Tidak ada Litmas yang menunggu anev dalam cakupan Anda (Mode Simulasi: semua tahun).' : 'Tidak ada Litmas episode aktif yang menunggu anev dalam cakupan Anda.' : 'Tidak ada Litmas pada tab ini.');
  } else {
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>No Permintaan</th><th>Klien</th><th>Jenis Litmas</th><th>Penulis</th><th>Pemeriksa</th><th>Tenggat</th><th>Menunggu sejak</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const jl = jenisLitmasByKode(r.jenis_litmas); return `<tr>
      <td><button class="linklike" onclick="openLitmasDetail(${r.litmas_id})">${esc(r.no_permintaan || '-')}</button></td>
      <td><b>${esc(r.klien_nama || '-')}</b><br><span class="muted small">${esc(noRegTampil(r) || '')}</span> ${kategoriBadge(r.kategori)}</td>
      <td>${esc(jl ? jl.nama : (r.jenis_litmas || '-'))}</td>
      <td>${esc(r.penulis_nama || '-')}${r.penulis_jabatan ? `<br><span class="muted small">${esc(JABATAN_LABEL_FE[r.penulis_jabatan] || r.penulis_jabatan)}</span>` : ''}</td>
      <td>${r.pemeriksa_nama ? esc(r.pemeriksa_nama) + (r.pemeriksa_jabatan ? `<br><span class="muted small">${esc(JABATAN_LABEL_FE[r.pemeriksa_jabatan] || r.pemeriksa_jabatan)}</span>` : '') : '<span class="muted">Belum ada</span>'}</td>
      <td>${fmtTgl(r.deadline)}</td>
      <td>${fmtTgl(r.tgl_selesai || r.tgl_ditugaskan)}</td>
      <td>${anevStatusBadge(r)}${r.laporan_draft ? `<br><span class="muted small">Draft versi ${esc(r.versi_draft || 1)}</span>` : ''}</td>
      <td><div class="btn-row">
        ${r.laporan_draft ? tombolPreviewHTML(r.laporan_draft.download_url, '⬇ Laporan v' + esc(r.versi_draft || 1), 'Laporan Litmas Draft', 'ghost sm') : ''}
        ${r.boleh_klaim ? `<button class="primary sm" onclick="klaimAnev(${r.litmas_id})">Ambil</button>` : ''}
        ${r.boleh_terima ? `<button class="primary sm" onclick="klaimAnev(${r.litmas_id})">Terima</button>` : ''}
        <button class="ghost sm" onclick="openLitmasDetail(${r.litmas_id})">${r.boleh_putuskan ? 'Periksa' : r.boleh_pilih_pemeriksa ? 'Pilih pemeriksa' : 'Detail'} →</button>
      </div></td></tr>`; }).join('')}
    </tbody></table></div>`;
  }
  const pr = document.getElementById('anevPrint');
  if (pr) pr.innerHTML = `<h2>Anev — Pemeriksaan Litmas</h2><p class="muted">Dicetak ${new Date().toLocaleDateString('id-ID')} • ${rows.length} Litmas</p>
    <table class="print-table"><thead><tr><th>No Permintaan</th><th>Klien</th><th>Kategori</th><th>Penulis</th><th>Pemeriksa</th><th>Status</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.no_permintaan || '-')}</td><td>${esc(r.klien_nama || '-')}</td><td>${esc(r.kategori || '-')}</td><td>${esc(r.penulis_nama || '-')}</td><td>${esc(r.pemeriksa_nama || '-')}</td><td>${esc(r.status_anev_label || '-')}</td></tr>`).join('')}
    </tbody></table>`;
}

// v1.76 — tab Riwayat Anev: klaim/terima, putusan Layak/Perlu
// Perbaikan + catatan, revisi draft — terbaru dulu, 200 terakhir
// dari server, scope pemeriksa ybs/pejabat/Admin TU.
function loadRiwayatAnevList(el) {
  const q = ANEV.q.trim().toLowerCase();
  const rows = (ANEV.data.riwayat || []).filter(e =>
    (!ANEV.kategori || e.kategori === ANEV.kategori)
    && (!q || [e.klien_nama, e.no_permintaan, e.pemeriksa_nama, e.label, e.catatan].some(x => String(x || '').toLowerCase().includes(q))));
  el.innerHTML = rows.length ? `<p class="muted small">Tindakan pemeriksa anev, terbaru dulu (maks. 200 terakhir).</p>
    <div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Pemeriksa</th><th>Tindakan</th><th>Litmas / Klien</th><th>Catatan</th></tr></thead><tbody>
    ${rows.map(e => `<tr>
      <td>${riwayatAnevWaktuHTML(e.waktu)}</td>
      <td><b>${esc(e.pemeriksa_nama || '-')}</b></td>
      <td>${riwayatAnevBadge(e)}<br><span class="muted small">${esc(e.label || '')}${e.versi ? ' • draft versi ' + esc(e.versi) : ''}</span></td>
      <td><button class="linklike" onclick="openLitmasDetail(${e.litmas_id})">${esc(e.no_permintaan || '-')}</button><br><span class="muted small">${esc(e.klien_nama || '-')}</span> ${kategoriBadge(e.kategori)}</td>
      <td>${esc(e.catatan || '-')}</td></tr>`).join('')}
    </tbody></table></div>`
    : emptyState('🕘', 'Belum ada riwayat anev', 'Klaim/terima tugas, putusan, dan revisi draft akan tercatat di sini.');
  const pr = document.getElementById('anevPrint');
  if (pr) pr.innerHTML = `<h2>Riwayat Anev</h2><p class="muted">Dicetak ${new Date().toLocaleDateString('id-ID')} • ${rows.length} tindakan</p>
    <table class="print-table"><thead><tr><th>Waktu</th><th>Pemeriksa</th><th>Tindakan</th><th>Litmas</th><th>Klien</th><th>Catatan</th></tr></thead><tbody>
    ${rows.map(e => `<tr><td>${riwayatAnevWaktuHTML(e.waktu)}</td><td>${esc(e.pemeriksa_nama || '-')}</td><td>${esc(e.label || '')}</td><td>${esc(e.no_permintaan || '-')}</td><td>${esc(e.klien_nama || '-')}</td><td>${esc(e.catatan || '-')}</td></tr>`).join('')}
    </tbody></table>`;
}
let ANTREAN_ROWS = [], JADWAL_SIDANG_ROWS = [];
async function renderAntrianTPP(v) {
  let rows = [], jadwal = [];
  try {
    [rows, jadwal] = await Promise.all([api('/api/antrian-tpp'), api('/api/sidang/jadwal')]);
  } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat antrean: ${esc(e.message)}</div>`; return; }
  ANTREAN_ROWS = rows; JADWAL_SIDANG_ROWS = jadwal;
  const operator = adalahOperatorTppUI();
  const jadwalTerbuka = jadwal.filter(j => j.pendaftaran_terbuka);
  // v1.79 — isi tab Antrean saja; judul menu, tab, dan tombol Buat
  // Jadwal ada di shell renderSidang. Pendaftaran tutup otomatis
  // saat waktu sidang tiba (aturan lama, tidak berubah).
  v.innerHTML = `
    <div class="btn-row" style="justify-content:flex-end;margin-top:12px"><button class="ghost sm" onclick="gantiTabSidang('antrean')">↻ Muat ulang</button></div>
    <div class="section-label">Jadwal Sidang TPP</div>
    ${jadwal.length ? `<div class="table-wrap"><table><thead><tr><th>No Sidang</th><th>Tanggal / Waktu</th><th>Tempat / Ruang</th><th>Peserta</th><th>Pendaftaran</th><th></th></tr></thead><tbody>
    ${jadwal.slice(0, 20).map(j => `<tr>
      <td><b>${esc(j.no_sidang || '-')}</b><br><span class="muted small">${esc(j.jenis_sidang_label || '')}</span></td>
      <td>${fmtTgl(j.tanggal)}${j.waktu ? ' • ' + esc(j.waktu) + ' WIB' : ''}</td>
      <td>${esc(j.tempat || '-')}${j.keterangan ? '<br><span class="muted small">' + esc(j.keterangan) + '</span>' : ''}</td>
      <td>${j.jumlah_peserta || 0} peserta</td>
      <td><span class="badge ${j.pendaftaran_terbuka ? '' : 'danger'}">${esc(j.pendaftaran_label || '-')}</span></td>
      <td><div class="btn-row"><button class="ghost sm" onclick="show('sidang', ${j.id})">Detail</button>${operator && j.pendaftaran_terbuka ? `<button class="ghost sm" onclick="tutupBukaPendaftaran(${j.id}, 'tutup')">Tutup</button>` : ''}${operator && !j.pendaftaran_terbuka ? `<button class="ghost sm" onclick="tutupBukaPendaftaran(${j.id}, 'buka')">Buka Lagi</button>` : ''}</div></td></tr>`).join('')}
    </tbody></table></div>` : '<p class="muted small">Belum ada jadwal sidang — Operator Sidang TPP membuat jadwalnya dulu.</p>'}
    <div class="section-label">Kasus Layak Sidang (${rows.length})</div>
    ${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Usulan / Litmas</th><th>PK</th><th>Layak Sidang</th><th>Pilih Jadwal</th><th></th></tr></thead><tbody>
    ${rows.map(a => { const boleh = operator || a.boleh_daftar === 1 || (ME.peran === 'PK' && Number(a.pk_id_efektif ?? a.pk_id) === Number(ME.id)); return `<tr>
      <td><button class="linklike" onclick="show('profil',${a.klien_id})"><b>${esc(a.klien_nama || '—')}</b></button><br><span class="muted small">${esc(noRegTampil(a))} • ${esc(a.kategori || '')}</span></td>
      <td>${esc(a.litmas_jenis || a.jenis_usulan || '')}<br><span class="muted small">${esc(a.litmas_no || '')} • ${a.anev_pemeriksa_nama ? 'Anev oleh ' + esc(a.anev_pemeriksa_nama) : 'Dianggap lulus anev (historis)'}</span></td>
      <td>${esc(a.pk_nama || '-')}</td>
      <td>${fmtTgl(a.tgl_lolos_anev)}</td>
      <td><select id="jadwalPilih-${a.litmas_id}" ${boleh && jadwalTerbuka.length ? '' : 'disabled'}>
        ${jadwalTerbuka.length ? jadwalTerbuka.map(j => `<option value="${j.id}">${fmtTgl(j.tanggal)}${j.waktu ? ' ' + esc(j.waktu) : ''} — ${esc(j.tempat || j.no_sidang || '')}</option>`).join('') : (jadwal.length ? '<option value="">— Pendaftaran jadwal tutup —</option>' : '<option value="">— Belum ada jadwal terbuka —</option>')}
      </select></td>
      <td><div class="btn-row"><button class="primary sm" ${boleh && jadwalTerbuka.length ? '' : 'disabled'} onclick="openDaftarSidangModal(${a.litmas_id})">Daftarkan</button><button class="ghost sm" onclick="show('alur',${a.id})">Alur →</button></div>${!boleh ? '<div class="muted small">Hanya PK pemilik kasus / Operator TPP yang mendaftarkan.</div>' : (!jadwalTerbuka.length ? `<div class="muted small">${jadwal.length ? 'Pendaftaran jadwal yang ada sudah tutup — Operator Sidang TPP bisa membuka lagi dari Detail jadwal.' : 'Belum ada jadwal terbuka — Operator Sidang TPP membuat jadwalnya dulu.'}</div>` : '')}</td></tr>`; }).join('')}
    </tbody></table></div>` : emptyState('⚖️', 'Antrean kosong', 'Belum ada kasus yang lolos anev dan menunggu pendaftaran sidang.')}`;
}
function openDaftarSidangModal(litmasId) {
  const a = ANTREAN_ROWS.find(x => Number(x.litmas_id) === Number(litmasId));
  const sel = document.getElementById('jadwalPilih-' + litmasId);
  const jadwalId = sel ? sel.value : '';
  if (!a || !jadwalId) { toast('Pilih jadwal sidang yang terbuka dulu.', 'err'); return; }
  const j = JADWAL_SIDANG_ROWS.find(x => String(x.id) === String(jadwalId));
  openModal('Daftarkan ke Sidang TPP — ' + (a.klien_nama || ''),
    `<form id="daftarSidangForm" onsubmit="event.preventDefault(); submitDaftarSidang(${litmasId}, ${jadwalId})">
      <p class="muted small">Litmas <b>${esc(a.litmas_no || '')}</b> • Jadwal: <b>${fmtTgl(j.tanggal)}${j.waktu ? ' ' + esc(j.waktu) + ' WIB' : ''}</b> — ${esc(j.tempat || '')}</p>
      <label>Jenis usulan <span class="muted small">(otomatis dari registrasi)</span></label><input id="dsJenisUsulan" value="${esc(a.litmas_jenis || '')}" readonly>
      <label>Asal permohonan <span class="muted small">(otomatis dari registrasi)</span></label><input id="dsAsal" value="${esc(a.litmas_pemohon || '')}" readonly>
      <label>Rekomendasi PK</label><textarea id="dsRekomendasi" rows="2">${esc(a.litmas_rekomendasi || '')}</textarea>
      <label>Deskripsi usulan</label><textarea id="dsDeskripsi" rows="2" placeholder="Ringkasan usulan untuk sidang…"></textarea>
      <label>Kelengkapan berkas</label><select id="dsKelengkapan"><option value="">— Pilih —</option><option ${a.litmas_kelengkapan === 'Lengkap' ? 'selected' : ''}>Lengkap</option><option ${a.litmas_kelengkapan === 'Belum Lengkap' ? 'selected' : ''}>Belum Lengkap</option></select>
      <label>Tingkat risiko</label><select id="dsRisiko"><option value="">— Pilih —</option>${['Rendah', 'Sedang', 'Tinggi'].map(r => `<option ${a.tingkat_risiko === r || a.klien_asesmen_risiko === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('daftarSidangForm').requestSubmit()">Daftarkan Peserta</button>`);
}
async function submitDaftarSidang(litmasId, jadwalId) {
  // v1.77: jenis usulan + asal permohonan otomatis dari registrasi
  // di server — form tidak mengirimnya lagi.
  const body = { litmas_id: litmasId,
    rekomendasi: $('#dsRekomendasi').value.trim(),
    deskripsi_usulan: $('#dsDeskripsi').value.trim(),
    kelengkapan: $('#dsKelengkapan').value,
    tingkat_risiko: $('#dsRisiko').value || null };
  try {
    await api('/api/sidang/' + jadwalId + '/klien', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Terdaftar pada jadwal Sidang TPP — tahap Monitoring menjadi Sidang TPP.');
    show('sidang', jadwalId);
  } catch (e) { toast(e.message, 'err'); }
}
async function renderAlurDetail(v, id) {
  let a;
  try { a = await api('/api/alur/' + id); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat alur: ${esc(e.message)}</div><p><button class="ghost" onclick="show('monitoring', undefined, {kembali:true})">← Kembali ke Monitoring</button></p>`; return; }
  const st = a.surat_tugas;
  v.innerHTML = `
  <div class="card anim-in-1">
    <button class="ghost sm noprint" onclick="show('monitoring', undefined, {kembali:true})">← Kembali ke Monitoring</button>
    <div class="card-head" style="margin-top:10px"><div><h2>Alur Kasus — ${esc(a.klien_nama || '—')}</h2>
    <p class="muted" style="margin:0">Nomor Registrasi <b style="color:var(--ink)">${esc(noRegTampil(a) || '-')}</b> • Usulan <b style="color:var(--ink)">${esc(a.jenis_usulan || '')}</b>${a.litmas_no ? ' • Litmas ' + esc(a.litmas_no) : ''} • PK: <b style="color:var(--ink)">${esc(a.pk_nama || '-')}</b></p></div>
    <div class="btn-row">${alurTahapBadge(a.tahap_monitoring || a.tahap)}</div></div>
    <div class="divider"></div>
    <div class="section-label" style="margin-top:0">Tahap alur</div>
    <div class="mini-steps">${ALUR_TAHAP_LIST.map((t, i) => { const cur = ALUR_TAHAP_LIST.indexOf(a.tahap_monitoring || tahapMonitoringFE(a.tahap)); return `<div class="mini-step ${i < cur ? 'done' : i === cur ? 'active' : ''}"><div class="mini-dot">${i < cur ? '✓' : i + 1}</div><div class="mini-label">${ALUR_TAHAP_LABEL_FE[t]}</div></div>`; }).join('')}</div>
    ${a.klien_id ? `<p class="hint" style="margin-top:10px"><button class="linklike" onclick="show('profil',${a.klien_id})">Profil Klien 360 klien →</button></p>` : ''}
  </div>
  <div class="card anim-in-2"><div class="card-head"><div><h3>${a.litmas_id ? 'Dokumen Tugas — Surat Perintah (Sprint)' : 'Surat Tugas'}</h3><p class="muted" style="margin:0">${a.litmas_id ? 'Satu penunjukan = satu Surat Perintah (Sprint).' : 'Diterbitkan otomatis saat PK ditunjuk untuk layanan non-Litmas.'}</p></div>
    ${st ? tombolPreviewHTML('/api/surat-tugas/' + st.id + '/cetak', '🖨 Cetak Surat Tugas', 'Surat Tugas ' + (st.nomor || ''), 'gold', 'Surat Tugas ' + (st.nomor || st.id) + '.html') : ''}</div>
    ${a.litmas_id ? `<p>${sprintButtonsHTML(a.litmas_id, a.sprint)}</p>` : ''}
    ${st ? `${a.litmas_id ? '<p class="hint">Surat Tugas lama penunjukan ini — riwayat, tetap terbaca.</p>' : ''}<dl class="kv"><dt>Nomor</dt><dd><b>${esc(st.nomor)}</b> <span class="badge gold">DRAFT</span></dd><dt>PK</dt><dd>${esc(a.pk_nama || '-')}</dd><dt>Layanan / tugas</dt><dd>${esc(st.jenis_layanan || '-')}</dd><dt>Tanggal terbit</dt><dd>${fmtTgl(st.tgl_terbit)}</dd><dt>Batas pelaksanaan</dt><dd>${fmtTgl(st.deadline)}</dd></dl>` : `<p class="muted">${a.litmas_id ? 'Sprint lahir otomatis saat PK ditunjuk.' : 'Belum ada surat tugas — diterbitkan otomatis saat PK ditunjuk.'}</p>`}
  </div>
  <div class="card anim-in-3"><div class="card-head"><div><h3>Bukti Pelaksanaan PK</h3></div></div>
    ${a.pelaksanaan ? buktiPelaksanaanBacaSajaHTML({ pk_id: a.pk_id, pelaksanaan: a.pelaksanaan }) : ''}
    ${(a.bukti || []).length ? `<ul class="timeline">${a.bukti.map(b => `<li><b>${b.jenis === 'MULAI_KERJA' ? '▶️ Mulai kerja' : b.jenis === 'DOKUMEN' ? '📎 Dokumen' : b.jenis === 'LITMAS' ? '📄 Litmas dikirim' : '📝 Catatan'}</b> — ${esc(b.judul)}<br><span class="muted small">${fmtTgl(b.created_at)} oleh ${esc(b.created_nama || '—')}${b.catatan ? '<br>' + esc(b.catatan) : ''}</span></li>`).join('')}</ul>` : '<p class="muted small">Belum ada bukti pelaksanaan.</p>'}
  </div>
  <div class="card anim-in-4"><div class="card-head"><div><h3>Timeline Alur</h3></div></div>
    ${(a.events || []).length ? `<ul class="timeline">${a.events.map(e => `<li>${alurEventIcon(e.jenis)} <b>${esc(e.judul)}</b><br><span class="muted small">${fmtTgl(e.created_at)}${e.actor_nama ? ' oleh ' + esc(e.actor_nama) : ''}${e.catatan ? '<br>' + esc(e.catatan) : ''}</span></li>`).join('')}</ul>` : '<p class="muted small">Belum ada event.</p>'}
  </div>
  ${a.sidang ? `<div class="card anim-in-5"><div class="card-head"><div><h3>Sidang TPP</h3></div><button class="ghost sm" onclick="show('sidang',${a.sidang.id})">Detail Sidang →</button></div>
    <dl class="kv"><dt>No sidang</dt><dd><b>${esc(a.sidang.no_sidang || '-')}</b></dd><dt>Tanggal</dt><dd>${fmtTgl(a.sidang.tanggal)}</dd>${a.sidang.tempat ? `<dt>Tempat</dt><dd>${esc(a.sidang.tempat)}</dd>` : ''}<dt>Status</dt><dd>${esc(sidangStatusLabel(a.sidang.status))}</dd></dl>
    ${a.finalisasi ? `<p class="muted small">Pengiriman Srikandi: ${finalisasiBadge(a.finalisasi.status)}${a.finalisasi.nomor_surat_keluar ? ' • No. surat keluar ' + esc(a.finalisasi.nomor_surat_keluar) : ''}${a.finalisasi.tgl_kirim_srikandi ? ' • Terkirim ' + fmtTgl(a.finalisasi.tgl_kirim_srikandi) : ''}</p>` : ''}</div>` : ''}`;
}
/* ---------- v1.10: Fungsi Tugas ---------- */
// v1.11 — kartu dashboard Alur Otomatis + Monitoring: menunggu jadwal sidang
// (kasus lolos anev) + alur yang butuh perhatian (deadline/anev/antrean).
function dashboardV111HTML(d) {
  if (hakLihat('monitoring') === false && hakLihat('alur') === false) return '';
  const nJadwal = d.alurMenungguJadwal || 0;
  const nPerhatian = d.alurPerluPerhatian || 0;
  return `<div class="card anim-in-2"><div class="card-head"><div><h3>Alur Otomatis &amp; Monitoring</h3><p class="muted" style="margin:0">Registrasi → anev → sidang → Srikandi → selesai.</p></div><button class="gold sm" onclick="show('monitoring')">Buka Monitoring →</button></div>
  <div class="grid" style="margin-top:6px">
    <div class="stat accent-amber"><div class="stat-icon">${ico('gavel', 20)}</div><b data-count="${nJadwal}">0</b><span>Menunggu jadwal sidang</span><div class="stat-sub">Layak Sidang, belum ada tanggal sidang • <button class="linklike" onclick="show('sidang', 'antrean')">Antrean Sidang TPP →</button></div></div>
    <div class="stat ${nPerhatian ? 'accent-red' : 'accent-green'}"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${nPerhatian}">0</b><span>Alur butuh perhatian</span><div class="stat-sub">${nPerhatian ? 'Tenggat lewat / anev belum ditugaskan / antrean lama' : 'Tidak ada alur yang bermasalah'} • <button class="linklike" onclick="show('monitoring')">Lihat →</button></div></div>
  </div></div>`;
}

/* ---------- v1.10: Fungsi Tugas ---------- */
// Kartu dashboard — baris chip fungsi yang dipegang user yang login.
// v2.21 — Beranda PK tanpa kartu "Fungsi saya" (permintaan Fayhsa
// 19 Des 2026: "Fungsi saya juga ilangin aja dari dashboard pk"):
// peran persis 'PK' (definisi dashboard existing, sama v2.20) tidak
// merender kartu ini sama sekali — PK ber-fungsi tambahan tetap
// dashboard PK. Ini hanya tampilan Beranda: FUNGSI_SAYA tetap
// dimuat (hak fungsi Operator dll. tetap jalan), API/hak akses/
// menu Fungsi Tugas tidak diubah. Peran lain persis seperti semula.
function dashboardFungsiHTML() {
  if (ME && ME.peran === 'PK') return '';
  const list = fungsiSayaList();
  if (!list.length) return '';
  return `<div class="card anim-in-2"><div class="card-head"><div><h3>Fungsi saya</h3><p class="muted" style="margin:0">Hak fungsi digabung dengan hak peran.</p></div>${can(['ADMIN_TU']) ? '<button class="ghost sm" onclick="show(\'fungsi\')">Kelola Fungsi Tugas →</button>' : ''}</div>
  <div class="info-chips">${list.map(fungsiChipHTML).join('')}</div></div>`;
}

/* ---------- v1.9: Data Perlu Perbaikan ---------- */
const PERB = { jenis: '', status: 'MENUNGGU', q: '', page: 1, limit: 25, arsip: '' }; // v1.98 arsip: ''=antrean aktif, 'arsip', 'semua'
// v1.45 — kategori turunan (PK/ekspirasi/penjamin/kecamatan/tgl lahir
// kosong): daftar dihitung server dari data yang ada, dicicil sesuai
// caseload; melengkapi data lewat Profil Klien 360 / Penunjukan PK wizard / detail
// Litmas yang sudah ada.
const PERB_KAT = { kode: '', q: '', page: 1, limit: 25 };
let PERB_KAT_ROWS = [];
let PERB_ROWS = [], PERB_RINGK = null, PERB_DETAIL = null;
const PERB_JENIS_LABEL = { KLIEN: 'Klien', LITMAS: 'Litmas', SIDANG_TPP: 'Sidang TPP', KEDUDUKAN: 'Kedudukan' };
const PERB_STATUS_BADGE = { MENUNGGU: 'warn', DIPERBAIKI: '', DITOLAK: 'danger' };
function perbStatusBadge(s) { return `<span class="badge ${PERB_STATUS_BADGE[s] || 'slate'}">${s === 'MENUNGGU' ? 'Menunggu' : s === 'DIPERBAIKI' ? 'Diperbaiki' : 'Ditolak'}</span>`; }
function perbJenisBadge(j) { return `<span class="badge ${j === 'KLIEN' ? 'info' : j === 'LITMAS' ? 'violet' : 'gold'}">${PERB_JENIS_LABEL[j] || j}</span>`; }
// Kartu dashboard v1.9 — tampil bila peran punya hak lihat modul perbaikan.
// v1.20: disembunyikan untuk PK — angka "baris menunggu" di sini global
// (semua impor), bukan caseload PK, jadi menyesatkan di Beranda PK.
// v1.26: angka itu kini mengikuti akun login (rancangan §2), jadi kartu
// ditampilkan lagi untuk PK dengan total scope-nya.
function dashboardPerbaikanHTML(d) {
  if (hakLihat('perbaikan') === false) return '';
  const n = d.perbaikanMenunggu || 0;
  const pk = d.pkKosong || null; // v1.56 null untuk PK biasa
  return `<div class="card anim-in-2"><div class="card-head"><div><h3>Data Perlu Perbaikan</h3><p class="muted" style="margin:0">Baris impor yang tidak bisa diputuskan mesin — dibenahi dulu, baru diterapkan ke data.</p></div><button class="gold sm" onclick="show('perbaikan')">Buka →</button></div>
  <div class="grid" style="margin-top:6px">
    <div class="stat accent-amber"><div class="stat-icon">${ico('alert', 20)}</div><b data-count="${n}">0</b><span>Baris menunggu perbaikan</span><div class="stat-sub">Klien, Litmas &amp; Sidang TPP dari impor (total ${d.perbaikanTotal || 0} baris aktif${d.perbaikanArsipBerakhir ? ` • ${d.perbaikanArsipBerakhir} menunggu di Arsip Berakhir` : ''})</div></div>
    ${pk && bisaLihatPkKosong() ? `<div class="stat"><div class="stat-icon">${ico('users', 20)}</div><b data-count="${pk.klien || 0}">0</b><span>Klien berjalan tanpa PK</span><div class="stat-sub">Tanpa arsip Berakhir • <button class="linklike" onclick="bukaKlienPkKosong()">Penunjukan PK →</button></div></div>
    <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b data-count="${pk.litmas || 0}">0</b><span>Litmas tanpa PK</span><div class="stat-sub"><button class="linklike" onclick="bukaLitmasPkKosong()">Lihat Litmas →</button></div></div>` : ''}
  </div></div>`;
}
function bukaKlienPkKosong() { KLIEN_FILTER.pk_kosong = '1'; KLIEN_PAGE = 1; show('klien'); }
function bukaLitmasPkKosong() { LITMAS.pk_kosong = '1'; LITMAS.page = 1; show('litmas'); }
// v1.25 — drill-down kartu Beranda (pola bukaKlienPkKosong): kartu bisa
// diklik dan membuka tabel + filter yang sama dengan angka kartu.
function bukaKlienKeaktifan(k) { KLIEN_FILTER.keaktifan = k || ''; KLIEN_FILTER.bebas_murni = ''; KLIEN_FILTER.akhir_30 = ''; KLIEN_FILTER.tanpa_tgl_mulai = ''; KLIEN_PAGE = 1; show('klien'); }
function bukaKlienArsip() { KLIEN_FILTER.keaktifan = 'arsip'; KLIEN_FILTER.bebas_murni = ''; KLIEN_FILTER.akhir_30 = ''; KLIEN_FILTER.tanpa_tgl_mulai = ''; KLIEN_PAGE = 1; show('klien'); }
function bukaKlienBebasMurni() { KLIEN_FILTER.keaktifan = 'arsip'; KLIEN_FILTER.bebas_murni = '1'; KLIEN_FILTER.akhir_30 = ''; KLIEN_FILTER.tanpa_tgl_mulai = ''; KLIEN_PAGE = 1; show('klien'); }
function bukaKlienAkhir30() { KLIEN_FILTER.akhir_30 = '1'; KLIEN_FILTER.keaktifan = ''; KLIEN_FILTER.bebas_murni = ''; KLIEN_FILTER.tanpa_tgl_mulai = ''; KLIEN_PAGE = 1; show('klien'); }
function bukaKlienTanpaTglMulai() { KLIEN_FILTER.tanpa_tgl_mulai = '1'; KLIEN_FILTER.keaktifan = ''; KLIEN_FILTER.bebas_murni = ''; KLIEN_FILTER.akhir_30 = ''; KLIEN_PAGE = 1; show('klien'); }
function bukaLitmasBerjalan() { LITMAS.berjalan = '1'; LITMAS.tahun = 'semua'; LITMAS.page = 1; show('litmas'); }
function bukaLitmasTerdaftar(t) { LITMAS.terdaftar = t; LITMAS.tahun = 'semua'; LITMAS.page = 1; show('litmas'); }
function bukaAgendaHariIni() { AG.dari = todayISO(0); AG.sampai = todayISO(0); show('agenda'); }
// v1.50 — tidak ada lagi penetapan PK terpisah: PK ditunjuk satu
// pintu lewat wizard Registrasi (Penunjukan PK & Tugas) / alih
// tugas resmi, supaya tugas, sprint, dan pengingat tidak beda orang.

async function renderPerbaikan(v) {
  PERB.page = 1;
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Data Perlu Perbaikan</h2><p class="muted" style="margin:0">Baris impor yang perlu dibenahi manual, lalu <b>Terapkan</b> supaya masuk ke data klien / Litmas / sidang. Klien yang sudah berakhir terarsip otomatis.</p></div>
    <button class="ghost" onclick="show('perbaikan')">↻ Muat ulang</button></div>
    <div class="toolbar" style="margin-top:10px">
      <select onchange="PERB.arsip=this.value; PERB.page=1; PERB_KAT.page=1; loadPerbaikanRingkasan(); loadPerbaikanKategori(); loadPerbaikanList(); if (PERB_KAT.kode) loadPerbaikanKategoriList();">
        <option value="" ${PERB.arsip === '' ? 'selected' : ''}>Antrean aktif (tanpa arsip)</option>
        <option value="arsip" ${PERB.arsip === 'arsip' ? 'selected' : ''}>Arsip Berakhir</option>
        <option value="semua" ${PERB.arsip === 'semua' ? 'selected' : ''}>Semua termasuk arsip</option>
      </select>
    </div>
    <div id="perbRingk">${skeletonSection('panel')}</div>
    <div id="perbKategori" style="margin-top:18px">${skeletonSection('panel')}</div>
    <div id="perbKategoriList">${skeletonSection('tabel')}</div>
    <h3 style="margin:22px 0 0">Baris impor manual</h3>
    <div class="toolbar" style="margin-top:10px">
      <div class="search"><input id="perbQ" placeholder="Cari nama / no register / alasan…" value="${esc(PERB.q)}" oninput="PERB.q=this.value; debounced('perb', ()=>{PERB.page=1; loadPerbaikanList();})"></div>
      <select onchange="PERB.jenis=this.value; PERB.page=1; loadPerbaikanList()"><option value="">Semua jenis</option><option value="KLIEN" ${PERB.jenis === 'KLIEN' ? 'selected' : ''}>Klien</option><option value="LITMAS" ${PERB.jenis === 'LITMAS' ? 'selected' : ''}>Litmas</option><option value="SIDANG_TPP" ${PERB.jenis === 'SIDANG_TPP' ? 'selected' : ''}>Sidang TPP</option><option value="KEDUDUKAN" ${PERB.jenis === 'KEDUDUKAN' ? 'selected' : ''}>Kedudukan</option></select>
      <select onchange="PERB.status=this.value; PERB.page=1; loadPerbaikanList()"><option value="">Semua status</option><option value="MENUNGGU" ${PERB.status === 'MENUNGGU' ? 'selected' : ''}>Menunggu</option><option value="DIPERBAIKI" ${PERB.status === 'DIPERBAIKI' ? 'selected' : ''}>Diperbaiki</option><option value="DITOLAK" ${PERB.status === 'DITOLAK' ? 'selected' : ''}>Ditolak</option></select>
    </div>
    <div id="perbList">${skeletonSection('tabel')}</div>
  </div>`;
  await loadPerbaikanRingkasan();
  loadPerbaikanKategori();
  loadPerbaikanList();
}
async function loadPerbaikanRingkasan() {
  const el = $('#perbRingk'); if (!el) return;
  el.innerHTML = skeletonSection('panel'); // v2.05
  try {
    const r = await api('/api/perbaikan/ringkasan' + (PERB.arsip ? '?arsip=' + PERB.arsip : ''));
    PERB_RINGK = r;
    const pj = r.per_jenis || {};
    const pk = r.pk_kosong || null; // v1.56 null untuk PK biasa
    el.innerHTML = `
    <div class="grid" style="margin-top:14px">
      <div class="stat accent-amber"><div class="stat-icon">${ico('alert', 20)}</div><b>${r.menunggu}</b><span>Menunggu perbaikan${PERB.arsip === 'arsip' ? ' (Arsip Berakhir)' : PERB.arsip === 'semua' ? ' (termasuk arsip)' : ''}</span><div class="stat-sub">dari total ${r.total} baris manual${PERB.arsip === '' ? ' aktif' : ''} • ${r.diperbaiki} diperbaiki • ${r.ditolak} ditolak${PERB.arsip === '' && r.arsip_berakhir && r.arsip_berakhir.menunggu ? ` • ${r.arsip_berakhir.menunggu} menunggu di Arsip Berakhir` : ''}</div></div>
      <div class="stat"><div class="stat-icon">${ico('users', 20)}</div><b>${(pj.KLIEN || {}).menunggu || 0}</b><span>Klien menunggu</span><div class="stat-sub">${(pj.KLIEN || {}).diperbaiki || 0} diperbaiki • ${(pj.KLIEN || {}).ditolak || 0} ditolak</div></div>
      <div class="stat"><div class="stat-icon">${ico('doc', 20)}</div><b>${(pj.LITMAS || {}).menunggu || 0}</b><span>Litmas menunggu</span><div class="stat-sub">${(pj.LITMAS || {}).diperbaiki || 0} diperbaiki • ${(pj.LITMAS || {}).ditolak || 0} ditolak</div></div>
      <div class="stat"><div class="stat-icon">${ico('gavel', 20)}</div><b>${(pj.SIDANG_TPP || {}).menunggu || 0}</b><span>Sidang TPP menunggu</span><div class="stat-sub">${(pj.SIDANG_TPP || {}).diperbaiki || 0} diperbaiki • ${(pj.SIDANG_TPP || {}).ditolak || 0} ditolak</div></div>
    </div>
    ${pk && bisaLihatPkKosong() ? `<div class="notice" style="margin-top:12px"><b>PK kosong (data impor)${PERB.arsip === 'arsip' ? ' — Arsip Berakhir' : PERB.arsip === '' ? ' — klien berjalan' : ''}:</b> ${pk.klien || 0} klien dan ${pk.litmas || 0} Litmas belum punya PK — nama PK historis dibiarkan kosong (tidak dibuatkan akun); staff menunjuk PK Monalisa yang aktif.
      <div class="btn-row" style="margin-top:8px"><button class="ghost sm" onclick="bukaKlienPkKosong()">Lihat klien tanpa PK →</button><button class="ghost sm" onclick="bukaLitmasPkKosong()">Lihat Litmas tanpa PK →</button></div></div>` : ''}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat ringkasan: ${esc(e.message)}</div>`; }
}

async function loadPerbaikanKategori() {
  const el = $('#perbKategori'); if (!el) return;
  el.innerHTML = skeletonSection('panel'); // v2.05
  try {
    const r = await api('/api/perbaikan/kategori' + (PERB.arsip ? '?arsip=' + PERB.arsip : ''));
    const daftar = r.kategori || [];
    el.innerHTML = `
    <h3 style="margin:0">Perlu dilengkapi per kategori</h3>
    <p class="muted small" style="margin:4px 0 0">Mengikuti data yang ada${ME && ME.peran === 'PK' ? ' untuk beban kasus Anda' : ''}${PERB.arsip === 'arsip' ? ' — hanya klien Berakhir — Arsip' : PERB.arsip === 'semua' ? ' — termasuk Arsip Berakhir' : ' — tanpa klien yang sudah berakhir'} — lengkapi lewat Profil Klien 360, lalu barisnya hilang sendiri. Klik kategori untuk melihat daftarnya.</p>
    <div class="grid" style="margin-top:12px">
      ${daftar.map(kat => `<div class="stat clickable" role="button" tabindex="0" ${PERB_KAT.kode === kat.kode ? 'style="outline:2px solid var(--gold); outline-offset:-2px"' : ''} onclick="pilihPerbaikanKategori('${kat.kode}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();pilihPerbaikanKategori('${kat.kode}')}">
        <b>${kat.jumlah}</b><span class="stat-label">${esc(kat.label)}</span>
        <div class="stat-sub">${kat.rincian ? `Klien ${kat.rincian.klien} • Litmas ${kat.rincian.litmas}` : esc(kat.keterangan)}</div></div>`).join('')}
    </div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat kategori: ${esc(e.message)}</div>`; }
}
function pilihPerbaikanKategori(kode) {
  PERB_KAT.kode = kode; PERB_KAT.page = 1; PERB_KAT.q = '';
  loadPerbaikanKategori();
  loadPerbaikanKategoriList();
}
async function loadPerbaikanKategoriList() {
  const el = $('#perbKategoriList'); if (!el || !PERB_KAT.kode) return;
  const fokusCari = document.activeElement && document.activeElement.id === 'perbKatQ';
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(PERB_KAT.page), limit: String(PERB_KAT.limit) });
  if (PERB_KAT.q) qs.set('q', PERB_KAT.q);
  if (PERB.arsip) qs.set('arsip', PERB.arsip); // v1.98
  try {
    const d = await api('/api/perbaikan/kategori/' + PERB_KAT.kode + '?' + qs.toString());
    const pg = pagedRows(d);
    PERB_KAT_ROWS = pg.rows; PERB_KAT.page = pg.page;
    const bisaTetapkan = bisaBagianRegistrasi(); // v1.47
    const kepala = `
    <div class="toolbar" style="margin-top:16px">
      <div class="search"><input id="perbKatQ" placeholder="Cari nama / no register…" value="${esc(PERB_KAT.q)}" oninput="PERB_KAT.q=this.value; debounced('perbKat', ()=>{PERB_KAT.page=1; loadPerbaikanKategoriList();})"></div>
    </div>
    <p class="muted small" style="margin:8px 0 0"><b>${esc(d.kategori.label)}</b> — ${esc(d.kategori.keterangan)} (${pg.total} baris)</p>`;
    if (!pg.rows.length) { el.innerHTML = kepala + emptyState('🎉', 'Tidak ada baris yang cocok', 'Kategori ini sudah lengkap untuk cakupan Anda, atau ubah kata kunci pencarian.'); return; }
    el.innerHTML = kepala + `<div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Nama / No Register</th><th>Kategori / Program</th><th>PK</th><th>Yang perlu dilengkapi</th><th class="actions">Aksi</th></tr></thead><tbody>
    ${pg.rows.map((r, i) => `<tr>
      <td><div class="cell-name"><div class="avatar sm ${avClass(r.nama || '?')}">${initials(r.nama || '?')}</div><div><b>${esc(r.nama || '(tanpa nama)')}</b><span>${esc(noRegTampil(r) || '-')}</span>${r.entitas === 'LITMAS' ? `<span>Litmas ${esc(r.no_permintaan || '-')}</span>` : ''}${r.arsip_berakhir ? '<span class="badge slate">Berakhir — Arsip</span>' : ''}</div></div></td>
      <td class="small">${esc(r.kategori || '-')}<br><span class="muted">${esc(programLabel(r.jenis_program) || '-')}</span></td>
      <td class="small">${esc(r.pk_nama || '—')}</td>
      <td class="small">${esc(r.alasan || '-')}</td>
      <td class="actions">${r.entitas === 'KLIEN' && PERB_KAT.kode === 'PK_KOSONG' && bisaTetapkan && !r.arsip_berakhir ? `<button class="gold sm" onclick="show('registrasi-wizard', {fresh:true})" title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK">+ Registrasi Baru</button> ` : ''}${r.entitas === 'LITMAS' ? `<button class="ghost sm" onclick="openLitmasDetail(${r.litmas_id})">Detail Litmas</button> ` : ''}<button class="primary sm" onclick="show('profil',${r.klien_id})">Profil Klien 360 →</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'perbaikan-kategori')}`;
    // Kotak cari ikut dirender ulang bersama daftar — kembalikan
    // fokusnya supaya petugas bisa lanjut mengetik.
    if (fokusCari) { const inp = $('#perbKatQ'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
  } catch (e) { el.innerHTML = `<div class="alert" style="margin-top:14px">Gagal memuat daftar kategori: ${esc(e.message)}</div>`; }
}
async function loadPerbaikanList() {
  const el = $('#perbList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams({ page: String(PERB.page), limit: String(PERB.limit) });
  if (PERB.jenis) qs.set('jenis', PERB.jenis);
  if (PERB.status) qs.set('status', PERB.status);
  if (PERB.q) qs.set('q', PERB.q);
  if (PERB.arsip) qs.set('arsip', PERB.arsip); // v1.98 pencarian tanpa filter arsip menemukan semua
  try {
    const d = await api('/api/perbaikan?' + qs.toString());
    const pg = pagedRows(d);
    PERB_ROWS = pg.rows; PERB.page = pg.page;
    if (!pg.rows.length) { el.innerHTML = emptyState('🔍', 'Tidak ada baris yang cocok', PERB.arsip === 'arsip' ? 'Tidak ada baris Arsip Berakhir yang cocok.' : 'Coba ubah kata kunci atau hapus filter jenis / status. Baris klien yang sudah berakhir ada di filter Arsip Berakhir.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Nama / No Register</th><th>Jenis</th><th>Alasan perlu perbaikan</th><th>Sumber</th><th>Status</th><th class="actions">Aksi</th></tr></thead><tbody>
    ${pg.rows.map(r => `<tr>
      <td><div class="cell-name"><div class="avatar sm ${avClass(r.nama || r.no_register || '?')}">${initials(r.nama || '?')}</div><div><b>${esc(r.nama || '(tanpa nama)')}</b><span>${esc(r.no_register || '-')}</span>${r.arsip_berakhir ? '<span class="badge slate">Berakhir — Arsip</span>' : ''}</div></div></td>
      <td>${perbJenisBadge(r.jenis)}</td>
      <td class="small perb-alasan" title="${esc(r.alasan)}">${esc((r.alasan || '').length > 140 ? r.alasan.slice(0, 140) + '…' : r.alasan)}</td>
      <td class="small muted">${esc(r.sumber || '-')}</td>
      <td>${perbStatusBadge(r.status)}</td>
      <td class="actions"><button class="primary sm" onclick="bukaPerbaikan(${r.id})">${r.status === 'MENUNGGU' && !r.arsip_berakhir ? 'Perbaiki →' : 'Lihat →'}</button></td></tr>`).join('')}
    </tbody></table></div>${pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'perbaikan')}`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat: ${esc(e.message)}</div>`; }
}
function perbHasilHTML(h) {
  if (!h) return '';
  const parts = [];
  if (h.klien_id) parts.push(`Klien #${h.klien_id} <button class="linklike" onclick="closeModal(); show('profil',${h.klien_id})">Profil Klien 360 →</button>`);
  if (h.kedudukan_id) parts.push('Kedudukan #' + h.kedudukan_id);
  if (h.litmas_id) parts.push('Litmas #' + h.litmas_id);
  if (h.sidang_id) parts.push('Sidang #' + h.sidang_id + ` <button class="linklike" onclick="closeModal(); show('sidang', 'jadwal')">Buka Sidang →</button>`);
  if (h.usulan_id) parts.push('Usulan #' + h.usulan_id);
  if (h.litmas_tidak_ditemukan) parts.push('Litmas tidak ditemukan (ditandai)');
  if (h.penjamin_id) parts.push('Penjamin #' + h.penjamin_id);
  return parts.length ? parts.join('<br>') : esc(JSON.stringify(h));
}
async function bukaPerbaikan(id) {
  let r;
  try { r = await api('/api/perbaikan/' + id); } catch (e) { toast(e.message, 'err'); return; }
  PERB_DETAIL = r;
  const d = r.data || {};
  const bisaUbah = (hakAksi('perbaikan', 'ubah') ?? can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']));
  const bisaTerapkan = (hakAksi('perbaikan', 'buat') ?? can(['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU']));
  const menunggu = r.status === 'MENUNGGU';
  const arsipBerakhir = !!r.arsip_berakhir; // v1.98 baca-saja selama klien Berakhir
  const hasil = r.hasil || null;
  openModal('Perbaikan #' + r.id + ' — ' + (PERB_JENIS_LABEL[r.jenis] || r.jenis),
    `${arsipBerakhir ? '<div class="notice"><span class="badge slate">Berakhir — Arsip</span> Baris ini terarsip karena kliennya sudah berakhir, jadi hanya bisa dilihat. Bila klien aktif lagi dengan episode baru, baris ini kembali ke antrean aktif otomatis.</div>' : ''}<div class="notice perb-alasan-box"><b>Kenapa baris ini perlu perbaikan?</b><br>${esc(r.alasan)}</div>
    <dl class="kv">
      <dt>Jenis</dt><dd>${perbJenisBadge(r.jenis)} ${perbStatusBadge(r.status)}${arsipBerakhir ? ' <span class="badge slate">Berakhir — Arsip</span>' : ''}</dd>
      <dt>Sumber</dt><dd>${esc(r.sumber || '-')}</dd>
      <dt>Masuk</dt><dd>${fmtTgl((r.created_at || '').slice(0, 10))}</dd>
      ${hasil ? `<dt>Hasil diterapkan</dt><dd>${perbHasilHTML(hasil)}</dd>` : ''}
      ${r.status === 'DITOLAK' ? `<dt>Alasan ditolak</dt><dd>${esc(r.catatan_perbaikan || '-')}</dd>` : ''}
      ${r.status === 'DIPERBAIKI' ? `<dt>Diperbaiki oleh</dt><dd>${esc(r.diperbaiki_nama || '-')} • ${fmtTgl((r.tgl_perbaiki || '').slice(0, 10))}${r.catatan_perbaikan ? `<br><span class="muted small">${esc(r.catatan_perbaikan)}</span>` : ''}</dd>` : ''}
    </dl>
    <div class="divider"></div>
    <h3>Data baris${arsipBerakhir ? ' (arsip — baca saja)' : ' (bisa diedit)'}</h3>
    ${arsipBerakhir ? '' : '<p class="hint">Data baru diterapkan setelah tombol <b>Terapkan ke Data</b> ditekan.</p>'}
    <div class="form-grid">${perbFormFields(r.jenis, d, arsipBerakhir)}</div>
    <div class="divider"></div>
    <h3>Data asli (legacy_json)</h3>
    <pre class="small perb-legacy">${esc(JSON.stringify(d.legacy_json || {}, null, 1))}</pre>`,
    menunggu && !arsipBerakhir ? `
      ${bisaUbah ? `<button class="primary" onclick="simpanPerbaikan(${r.id})">💾 Simpan Perubahan</button>` : ''}
      ${bisaTerapkan ? `<button class="gold" onclick="perbTerapkanPanel(${r.id})">✓ Terapkan ke Data</button>` : ''}
      ${bisaUbah ? `<button class="danger" onclick="perbTolakPanel(${r.id})">✕ Tolak Baris</button>` : ''}
      <button class="ghost" onclick="closeModal()">Tutup</button>`
    : `<button class="ghost" onclick="closeModal()">Tutup</button>`);
}
// Field kunci per jenis yang bisa diedit di modal detail. Nilai lama yang
// tidak ada di daftar opsi tetap dipertahankan (ditampilkan sebagai opsi
// "(nilai lama)") supaya Simpan tidak merusak data.
const PERB_FIELDS = {
  KLIEN: [
    ['nama', 'Nama lengkap', 'text', 1], ['nik', 'NIK', 'text'], ['kategori', 'Kategori', 'select:Dewasa,Anak'],
    ['jenis_kelamin', 'Jenis kelamin', 'select:L,P'], ['tgl_lahir', 'Tanggal lahir', 'date'], ['tempat_lahir', 'Tempat lahir', 'text'],
    ['jenis_program', 'Jenis program', 'select:PB,CB,CMB,ASIMILASI,DIVERSI,PENGAWASAN,KERJA_SOSIAL,ANAK_DI_BAWAH_12,MUTASI'],
    ['pasal', 'Pasal & tindak pidana', 'pasal-ref'],
    ['no_register_lapas_rutan', 'No register Lapas/Rutan', 'text'], ['vonis', 'Vonis pidana', 'text'], ['denda', 'Denda', 'text'],
    ['subsider_pidana', 'Subsider pidana', 'text'], ['uang_pengganti', 'Uang pengganti', 'text'],
    ['subsider_uang_pengganti', 'Subsider uang pengganti', 'text'],
    ['remisi_bulan', 'Remisi (bulan)', 'text'], ['remisi_hari', 'Remisi (hari)', 'text'],
    ['no_putusan', 'Nomor putusan', 'text'], ['tgl_putusan', 'Tanggal putusan', 'date'],
    ['no_eksekusi', 'Nomor surat eksekusi', 'text'], ['tgl_eksekusi', 'Tanggal surat eksekusi', 'date'],
    // v1.24 — 'status' DIHAPUS dari field perbaikan KLIEN: status klien
    // berubah otomatis mengikuti kedudukan, tidak bisa diedit manual
    // (server juga menolak perubahan kunci 'status' di PUT /api/perbaikan/:id).
    ['tgl_mulai', 'Tgl mulai pembimbingan', 'date'], ['tgl_akhir', 'Ekspirasi (tgl akhir)', 'date'],
    ['no_register_lama', 'No register klien lama', 'text'], ['no_register_litmas_lama', 'No register Litmas lama', 'text'],
    ['penjamin_nama', 'Nama penjamin', 'text'], ['penjamin_hubungan', 'Hubungan penjamin', 'saran:dl-hubungan'],
    ['alamat', 'Alamat', 'text'], ['no_hp', 'No HP', 'tel'], ['pendidikan_terakhir', 'Pendidikan', 'saran:dl-pendidikan'], ['pekerjaan', 'Pekerjaan', 'saran:dl-pekerjaan'], ['agama', 'Agama', 'select-agama'],
  ],
  LITMAS: [
    ['klien_nama', 'Nama klien', 'text', 1], ['klien_kategori', 'Kategori klien', 'select:Dewasa,Anak'],
    ['klien_tgl_lahir', 'Tgl lahir klien', 'date'], ['klien_tempat_lahir', 'Tempat lahir klien', 'text'],
    ['jenis_litmas', 'Jenis Litmas', 'select-litmas'], ['tgl_diterima', 'Tgl diterima', 'date'], ['tgl_permintaan', 'Tgl permintaan', 'date'],
    ['pemohon', 'Pemohon', 'saran:dl-upt-aph'], ['pasal', 'Pasal & tindak pidana', 'pasal-ref'],
    ['vonis', 'Vonis', 'text'], ['upt_asal', 'Asal Lapas/Rutan', 'saran:dl-lapas-rutan'], ['no_permintaan', 'No register Litmas', 'text'],
    ['no_surat_masuk', 'Nomor surat masuk', 'text'], ['no_surat_permintaan', 'Nomor surat permintaan', 'text'],
    ['no_register_lapas_rutan', 'No register Lapas/Rutan', 'text'],
    ['penjamin_nama', 'Nama penjamin', 'text'], ['penjamin_hubungan', 'Hubungan penjamin', 'saran:dl-hubungan'],
    ['status', 'Status', 'select:Masuk,Diproses,Selesai'],
  ],
  SIDANG_TPP: [
    ['klien_nama', 'Nama klien', 'text'], ['klien_kategori', 'Kategori klien', 'select:Dewasa,Anak'],
    ['klien_tgl_lahir', 'Tgl lahir klien', 'date'], ['tgl_sidang', 'Tanggal sidang', 'date', 1],
    ['tpp_ke', 'TPP ke-', 'text'], ['no_sidang', 'No sidang', 'text'], ['no_register_litmas', 'No register Litmas', 'text', 1],
    ['jenis_usulan', 'Jenis usulan', 'select:PB,CB,CMB,DIVERSI,SIDANG,PERAWATAN_LPAS,PENCABUTAN,MUTASI,PEMBINAAN_AWAL,PERUBAHAN_PIDANA,IZIN,ASIMILASI,SAKSI_KORBAN,ANAK_DI_BAWAH_12,ASESMEN,GRASI,CMK,PENDAMPINGAN,ANTAR_BAPAS,ASIMILASI_NON_PIHAK3,PENGAWASAN,KERJA_SOSIAL'],
    ['rekomendasi', 'Rekomendasi', 'select:Disetujui,Ditolak,Ditunda,Perlu Perbaikan,Diajukan'],
    ['rri_kategori', 'Kategori RRI', 'text'], ['ispn_nilai', 'Nilai ISPN', 'text'],
    ['residivis', 'Residivis (0/1)', 'text'], ['draft_litmas_url', 'Link draft Litmas', 'text'], ['penjamin_nama', 'Nama penjamin', 'text'],
  ],
  // v1.38 butir 1 — kedudukan tahap-akhir ambigu: petugas menentukan
  // tanggal akhir yang benar, lalu Terapkan menutup kedudukannya.
  KEDUDUKAN: [
    ['nama', 'Nama lengkap', 'text', 1], ['no_register_lama', 'No register klien lama', 'text'],
    ['program', 'Program kedudukan', 'text'], ['jenis_kedudukan', 'Jenis kedudukan', 'text'],
    ['tgl_tahap_akhir', 'Tgl fase akhir selesai (data lama)', 'date'],
    ['tgl_akhir', 'Tanggal akhir kedudukan yang benar', 'date', 1],
  ],
};
function perbFieldInput(key, label, type, d, req, nonaktif) {
  const dis = nonaktif ? ' disabled' : '';
  const v = d[key] ?? '';
  const id = 'pf_' + key;
  const reqMark = req ? ' <span class="req">*</span>' : '';
  if (type.startsWith('select:')) {
    const opts = type.slice(7).split(',');
    const keep = String(v) && !opts.includes(String(v)) ? `<option value="${esc(v)}" selected>${esc(v)} (nilai lama)</option>` : '';
    return `<div><label>${label}${reqMark}</label><select id="${id}"${dis}>${keep}${opts.map(o => `<option value="${esc(o)}" ${String(v) === o ? 'selected' : ''}>${o === '' ? '—' : esc(o)}</option>`).join('')}</select></div>`;
  }
  if (type === 'select-agama') { // v1.68 agama ubah data = daftar yang sama dengan wizard/penjamin
    return `<div><label>${label}${reqMark}</label><select id="${id}"${dis}>${agamaOptions(String(v || ''))}</select></div>`;
  }
  if (type === 'pasal-ref') { // v1.68 satu field pasal & tindak pidana; tindak/perkara/uu lama di data tidak dikirim = utuh
    return `<div><label>${label}${reqMark}</label><input id="${id}"${dis} value="${esc(v)}" placeholder="Ketik nomor pasal / nama tindak pidana, pilih dari referensi" onfocus="pasangAutocompletePasal('${id}','${id}_info',null,'${id}_ref')"><input type="hidden" id="${id}_ref"><p class="hint" id="${id}_info"></p></div>`;
  }
  if (type.startsWith('saran:')) { // v1.68 dropdown saran referensi, nilai lama tetap utuh
    return `<div><label>${label}${reqMark}</label><input id="${id}"${dis} list="${type.slice(6)}" placeholder="Pilih / ketik" value="${esc(v)}"></div>`;
  }
  if (type === 'select-litmas') {
    const opts = (JENIS_LITMAS.length ? JENIS_LITMAS : DEFAULT_JENIS_LITMAS).map(j => j.kode);
    const keep = String(v) && !opts.includes(String(v)) ? `<option value="${esc(v)}" selected>${esc(v)} (nilai lama)</option>` : '';
    return `<div><label>${label}${reqMark}</label><select id="${id}"${dis}>${keep}${opts.map(o => `<option value="${esc(o)}" ${String(v) === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
  }
  const t = type === 'date' ? 'date' : type === 'tel' ? 'tel' : 'text';
  // v2.25 — pf_no_hp isian nomor HP: paste langsung kanonis.
  const noHpAttr = key === 'no_hp' ? ' inputmode="tel" data-no-hp' : '';
  return `<div><label>${label}${reqMark}</label><input id="${id}"${dis} type="${t}"${noHpAttr} value="${esc(v)}"></div>`;
}
function perbFormFields(jenis, d, nonaktif) {
  return (PERB_FIELDS[jenis] || []).map(([k, label, type, req]) => perbFieldInput(k, label, type, d, req, nonaktif)).join('');
}
function perbKumpulkanForm(jenis) {
  const out = {};
  for (const [k] of (PERB_FIELDS[jenis] || [])) {
    const el = document.getElementById('pf_' + k);
    if (el) out[k] = el.value;
  }
  return out;
}
async function simpanPerbaikan(id) {
  const r = PERB_DETAIL; if (!r) return;
  const data = perbKumpulkanForm(r.jenis);
  try {
    await api('/api/perbaikan/' + id, { method: 'PUT', body: JSON.stringify({ data }) });
    toast('Perubahan disimpan.');
    closeModal(); loadPerbaikanList(); loadPerbaikanRingkasan(); refreshPerbaikanBadge();
  } catch (e) { toast(e.message, 'err'); }
}
function perbTerapkanPanel(id) {
  const r = PERB_DETAIL; if (!r) return;
  const d = r.data || {};
  let body = '';
  if (r.jenis === 'KLIEN') {
    body = `<p class="muted">Pilih salah satu:</p>
    <label class="chk"><input type="radio" name="pbMode" value="baru" checked> Buat <b>klien baru</b> dari data ini</label>
    <label class="chk"><input type="radio" name="pbMode" value="lama"> Tambahkan sebagai <b>kedudukan hukum</b> pada klien yang sudah ada</label>
    <div id="pbKlienBox" style="margin-top:10px">${klienPickerHTML('pbK', 'Klien yang sudah ada (bila pilih "kedudukan")')}</div>
    <p class="hint">Bila memilih klien yang sudah ada, baris ini jadi kedudukan hukum barunya. Bila klien baru, nomor registrasi dibuat otomatis bila kosong.</p>`;
  } else if (r.jenis === 'LITMAS') {
    body = `<p class="muted">Litmas ini milik klien siapa?</p>
    <label class="chk"><input type="radio" name="pbMode" value="auto" checked> Otomatis — server mencocokkan nama + tgl lahir; bila tidak ada yang cocok, <b>buat klien baru</b> dari data ini</label>
    <label class="chk"><input type="radio" name="pbMode" value="lama"> Tautkan ke klien yang sudah ada (pilih di bawah)</label>
    <div id="pbKlienBox" style="margin-top:10px">${klienPickerHTML('pbK', 'Klien pemilik Litmas')}</div>
    <p class="hint">Tenggat Litmas historis <b>tidak dihitung ulang</b>. Status diambil dari data baris (${esc(d.status || 'Masuk')}).</p>`;
  } else if (r.jenis === 'KEDUDUKAN') {
    body = `<p class="muted">Kedudukan <b>${esc(d.program || '-')}</b> klien ini masih Aktif tanpa tanggal akhir, padahal fase akhir selesai tercatat <b>${fmtTgl(d.tgl_tahap_akhir)}</b> dan ada riwayat kedudukan lain yang lebih baru.</p>
    <p class="hint">Terapkan menutup kedudukan itu dengan tanggal akhir <b>${fmtTgl(d.tgl_akhir || d.tgl_tahap_akhir)}</b> (ubah dulu di form bila tanggal yang benar berbeda). Bila pembimbingan ternyata masih berjalan, isi tanggal akhir masa depan — kedudukan tetap Aktif dengan tanggal akhir terisi.</p>`;
  } else {
    body = `<p class="muted">Sidang ini menaut ke Litmas yang mana?</p>
    <label>Cari Litmas (no register)</label>
    <div class="picker"><input class="dd-kontrol" id="pbLQ" placeholder="Ketik no register Litmas…" value="${esc(d.no_register_litmas || '')}"><button type="button" class="ghost" onclick="searchLitmasPicker('pbL')">🔍 Cari</button></div>
    <select id="pbLSel" style="margin-top:8px"><option value="">— Cari Litmas dulu, atau kosongkan bila Litmas tidak ditemukan —</option></select>
    <p class="hint">Bila Litmas tidak ditemukan, klien dicari/dibuat dari data baris.</p>
    <div style="margin-top:10px">${klienPickerHTML('pbK', 'Klien pemilik (bila Litmas tidak ditemukan)')}</div>
    <label>No sidang (ditemukan/dibuat dari nomor ini)</label>
    <input id="pbNoSidang" value="${esc(d.no_sidang || '')}" placeholder="cth: TPP-2024-01-05-1">
    <p class="hint">Sidang dengan nomor yang sama dipakai bersama.</p>`;
  }
  openModal('Terapkan ke Data — Perbaikan #' + r.id,
    body + `<div id="pbTerapkanErr"></div>`,
    `<button class="ghost" onclick="bukaPerbaikan(${r.id})">← Kembali</button>
     <button class="gold" onclick="submitPerbTerapkan(${r.id})">✓ Terapkan</button>`);
}
async function searchLitmasPicker(prefix) {
  const qEl = $('#' + prefix + 'Q'), sel = $('#' + prefix + 'Sel');
  const q = qEl ? qEl.value.trim() : '';
  if (!q) { toast('Ketik no register Litmas dulu.', 'err'); return; }
  try {
    const d = await api('/api/litmas?q=' + encodeURIComponent(q) + '&limit=10');
    const rows = pagedRows(d).rows;
    if (!rows.length) { sel.innerHTML = '<option value="">— Tidak ditemukan —</option>'; toast('Litmas tidak ditemukan.', 'err'); return; }
    sel.innerHTML = rows.map(l => `<option value="${l.id}">${esc(l.no_permintaan || '')} — ${esc(l.klien_nama || '')}</option>`).join('');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitPerbTerapkan(id) {
  const r = PERB_DETAIL; if (!r) return;
  const body = {};
  const mode = (document.querySelector('input[name="pbMode"]:checked') || {}).value;
  if (r.jenis === 'KLIEN' && mode === 'lama') {
    const kid = pickedKlien('pbK');
    if (!kid) { toast('Pilih dulu klien yang sudah ada.', 'err'); return; }
    body.klien_id = Number(kid);
  }
  if (r.jenis === 'LITMAS' && mode === 'lama') {
    const kid = pickedKlien('pbK');
    if (!kid) { toast('Pilih dulu klien pemilik Litmas.', 'err'); return; }
    body.klien_id = Number(kid);
  }
  if (r.jenis === 'SIDANG_TPP') {
    const ls = $('#pbLSel');
    if (ls && ls.value) body.litmas_id = Number(ls.value);
    const kid = pickedKlien('pbK');
    if (kid) body.klien_id = Number(kid);
    const ns = $('#pbNoSidang');
    if (ns && ns.value.trim()) body.no_sidang = ns.value.trim();
  }
  try {
    const hasil = await api('/api/perbaikan/' + id + '/selesaikan', { method: 'POST', body: JSON.stringify(body) });
    toast('Berhasil diterapkan' + (hasil.hasil && hasil.hasil.klien_id ? ' — klien #' + hasil.hasil.klien_id : '') + '.');
    closeModal(); loadPerbaikanList(); loadPerbaikanRingkasan(); refreshPerbaikanBadge();
  } catch (e) {
    const errEl = $('#pbTerapkanErr');
    if (errEl) errEl.innerHTML = `<div class="alert">${esc(e.message)}</div>`;
    else toast(e.message, 'err');
  }
}
function perbTolakPanel(id) {
  openModal('Tolak Baris Perbaikan #' + id,
    `<p class="muted">Baris yang ditolak tetap tersimpan sebagai riwayat (status DITOLAK) dan tidak bisa diterapkan lagi. Tulis alasannya:</p>
    <label>Alasan penolakan <span class="req">*</span></label>
    <textarea id="pbTolakAlasan" rows="3" placeholder="cth: Duplikat dari baris lain / data tidak bisa diverifikasi…"></textarea>
    <div id="pbTolakErr"></div>`,
    `<button class="ghost" onclick="bukaPerbaikan(${id})">← Kembali</button>
     <button class="danger solid" onclick="submitPerbTolak(${id})">✕ Tolak Baris</button>`);
}
async function submitPerbTolak(id) {
  const alasan = ($('#pbTolakAlasan') || {}).value || '';
  if (!alasan.trim()) { toast('Alasan penolakan wajib diisi.', 'err'); return; }
  try {
    await api('/api/perbaikan/' + id + '/tolak', { method: 'POST', body: JSON.stringify({ alasan: alasan.trim() }) });
    toast('Baris ditolak.');
    closeModal(); loadPerbaikanList(); loadPerbaikanRingkasan(); refreshPerbaikanBadge();
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Izin Luar Kota / Luar Negeri ---------- */
const IZIN_F = { jenis: '', status: '', q: '' };
let IZIN_ROWS = [];
async function renderIzin(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Izin Luar Kota &amp; Luar Negeri</h2><p class="muted" style="margin:0">Luar kota: permohonan → verifikasi PK → TPP → SK Kepala Bapas. Luar negeri: sama, di Bapas saja (disederhanakan, menyimpang dari alur 18 langkah PAS-05/2026). Rekomendasi Kejaksaan + bebas cekal Imigrasi tetap wajib.</p></div>
    <button class="gold" onclick="openIzinModal()">+ Ajukan Izin</button></div>
    <div class="toolbar">
      <select onchange="IZIN_F.jenis=this.value; loadIzinList()"><option value="">Semua jenis</option><option value="LUAR_KOTA">Luar Kota</option><option value="LUAR_NEGERI">Luar Negeri</option></select>
      <select onchange="IZIN_F.status=this.value; loadIzinList()"><option value="">Semua status</option>${['DIAJUKAN', 'VERIFIKASI_PK', 'TPP_BAPAS', 'DISETUJUI', 'SK_DITERBITKAN', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN'].map(s => `<option value="${s}">${IZIN_STEP_LABEL_FE[s]}</option>`).join('')}</select>
    </div>
    <div id="izinList">${skeletonSection('tabel')}</div>
  </div>`;
  loadIzinList();
}
async function loadIzinList() {
  const el = $('#izinList'); if (!el) return;
  el.innerHTML = skeletonSection('tabel'); // v2.05
  const qs = new URLSearchParams();
  if (IZIN_F.jenis) qs.set('jenis', IZIN_F.jenis);
  if (IZIN_F.status) qs.set('status', IZIN_F.status);
  try {
    const d = await api('/api/izin' + (qs.toString() ? '?' + qs.toString() : ''));
    const rows = Array.isArray(d) ? d : (d.rows || []);
    IZIN_ROWS = rows;
    if (!rows.length) { el.innerHTML = emptyState('✈️', 'Belum ada permohonan izin', 'Ajukan izin luar kota atau luar negeri untuk klien Aktif Bimbingan.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Klien</th><th>Jenis</th><th>Tujuan</th><th>Berangkat–Pulang</th><th>Status</th><th>Surat Izin</th><th></th></tr></thead><tbody>
    ${rows.map(i => `<tr><td><button class="linklike" onclick="show('profil',${i.klien_id})">${esc(i.klien_nama)}</button><br><span class="muted small">${esc(noRegTampil(i))}</span></td>
      <td><b>${IZIN_JENIS_LABEL[i.jenis] || i.jenis}</b><br><span class="muted small">Izin ke-${i.izin_ke} • ${esc(i.alasan || '')}</span></td>
      <td>${esc(i.tujuan)}</td><td>${fmtTgl(i.tgl_berangkat)} – ${fmtTgl(i.tgl_pulang)}</td>
      <td><span class="badge ${['SELESAI'].includes(i.status) ? 'slate' : ['DITOLAK', 'DIBATALKAN'].includes(i.status) ? 'danger' : 'info'}">${esc(IZIN_STEP_LABEL_FE[i.status] || i.status)}</span></td>
      <td class="small">${esc(i.no_surat_izin || '—')}${i.penetapan_oleh ? `<br><span class="muted">Ditetapkan: ${i.penetapan_oleh === 'MENTERI' ? 'Menteri' : i.penetapan_oleh === 'KEPALA_BAPAS' ? 'Kepala Bapas' : 'Dirjenpas'}</span>` : ''}</td>
      <td><button class="ghost sm" onclick="show('izin', ${i.id})">Lihat →</button></td></tr>`).join('')}
    </tbody></table></div>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat izin: ${esc(e.message)}</div>`; }
}
function openIzinModal() {
  openModal('Ajukan Izin Luar Kota / Luar Negeri',
    `<form id="izinForm" onsubmit="event.preventDefault(); submitIzin()">
      ${klienPickerHTML('izKlien', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <div class="form-grid">
        <div><label>Jenis izin <span class="req">*</span></label><select id="mIzJenis"><option value="LUAR_KOTA">Luar Kota</option><option value="LUAR_NEGERI">Luar Negeri</option></select></div>
        <div><label>Izin ke- <span class="req">*</span></label><input id="mIzKe" type="number" min="1" value="1"></div>
        <div><label>Tanggal berangkat <span class="req">*</span></label><input id="mIzBerangkat" type="date"></div>
        <div><label>Tanggal pulang <span class="req">*</span></label><input id="mIzPulang" type="date"></div>
      </div>
      <label>Tujuan <span class="req">*</span></label><input id="mIzTujuan" placeholder="cth: Bandung / Mekkah, Arab Saudi" required>
      <label>Alasan / kepentingan</label><textarea id="mIzAlasan" rows="2" placeholder="cth: Menjenguk keluarga / Ibadah umroh / Berobat"></textarea>
      <label>Tanggal permohonan</label><input id="mIzTgl" type="date" value="${todayISO(0)}">
      <p class="hint">Dokumen checklist dibuat otomatis per jenis izin. Lengkapi di Detail Izin sebelum Sidang TPP.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('izinForm').requestSubmit()">Ajukan Izin</button>`);
}
async function submitIzin() {
  const kid = pickedKlien('izKlien');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), jenis: $('#mIzJenis').value, tujuan: $('#mIzTujuan').value.trim(), alasan: $('#mIzAlasan').value.trim(), tgl_berangkat: $('#mIzBerangkat').value || null, tgl_pulang: $('#mIzPulang').value || null, tgl_permohonan: $('#mIzTgl').value || null, izin_ke: Number($('#mIzKe').value) || 1 };
  if (!body.tujuan) { toast('Tujuan wajib diisi.', 'err'); return; }
  try { const d = await api('/api/izin', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Permohonan izin diajukan (id ' + d.id + ').'); show('izin', d.id); }
  catch (e) { toast(e.message, 'err'); }
}
async function renderIzinDetail(v, id) {
  let iz;
  try { iz = await api('/api/izin/' + id); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat izin: ${esc(e.message)}</div>`; return; }
  const steps = iz.langkah || [];
  const idx = steps.findIndex(s => s.kode === iz.status);
  const nextStep = ['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(iz.status) ? null : steps[idx + 1];
  const dok = iz.dokumen_checklist || [];
  const dokWajibKurang = dok.filter(x => x.wajib && !x.ada);
  const canDecide = can(['KEPALA', 'KASI']);
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>${IZIN_JENIS_LABEL[iz.jenis] || iz.jenis} — ${esc(iz.tujuan)}</h2>
    <p class="muted" style="margin:0"><button class="linklike" onclick="show('profil',${iz.klien_id})">${esc(iz.klien_nama)}</button> • ${esc(noRegTampil(iz))} • Izin ke-${iz.izin_ke} • Permohonan ${fmtTgl(iz.tgl_permohonan)}</p></div>
    <span class="badge ${['SELESAI'].includes(iz.status) ? 'slate' : ['DITOLAK', 'DIBATALKAN'].includes(iz.status) ? 'danger' : 'info'}">${esc(IZIN_STEP_LABEL_FE[iz.status] || iz.status)}</span></div>
    <div class="section-label" style="margin-top:0">Alur (PAS-05 Bab III.D)</div>
    <div class="pipeline">${steps.map((s, i) => `<div class="pipe-step ${i < idx ? 'done' : i === idx ? 'active' : ''}"><div class="pipe-dot">${i < idx ? '✓' : i + 1}</div><div class="pipe-label">${esc(s.label)}</div></div>`).join('')}</div>
    <p class="muted small">Langkah saat ini: <b>${esc(IZIN_STEP_LABEL_FE[iz.status] || iz.status)}</b>${iz.no_surat_izin ? ` • Surat izin: <b>${esc(iz.no_surat_izin)}</b>${iz.tgl_surat_izin ? ' (' + fmtTgl(iz.tgl_surat_izin) + ')' : ''}` : ''}${iz.penetapan_oleh ? ` • Ditetapkan oleh: <b>${iz.penetapan_oleh === 'MENTERI' ? 'Menteri' : iz.penetapan_oleh === 'KEPALA_BAPAS' ? 'Kepala Bapas' : 'Dirjenpas'}</b>` : ''}</p>
    <div class="btn-row noprint">
      ${nextStep ? `<button class="primary" onclick="openIzinLangkahModal(${iz.id}, '${nextStep.kode}')">${nextStep.kode === 'TPP_BAPAS' ? 'Lanjut ke ' + esc(nextStep.label) + (canDecide ? '' : ' (Kepala/Kasi)') : 'Lanjut: ' + esc(nextStep.label)}</button>` : ''}
      ${!['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(iz.status) && canDecide ? `<button class="danger" onclick="batalkanIzin(${iz.id})">Batalkan / Cabut Izin</button>` : ''}
      <button class="ghost" onclick="cetakSuratPermohonanIzin(${iz.id})">🖨 Cetak Surat Permohonan</button>
      ${iz.no_surat_izin ? `<button class="ghost" onclick="cetakSuratIzin(${iz.id})">🖨 Cetak Surat Izin</button>` : ''}
      <button class="ghost" onclick="show('izin', undefined, {kembali:true})">← Kembali ke Daftar</button>
    </div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Checklist Dokumen</h3><span class="badge ${dokWajibKurang.length ? 'warn' : ''}">${dok.filter(x => x.ada).length}/${dok.length} terpenuhi</span></div>
    ${dokWajibKurang.length ? `<p class="muted small">⚠ Dokumen wajib yang belum ada: ${dokWajibKurang.map(x => esc(x.dokumen)).join('; ')} — wajib lengkap sebelum Sidang TPP Bapas.</p>` : '<p class="muted small">✅ Semua dokumen wajib sudah ada.</p>'}
    <div id="izinDokList">${dok.map((x, i) => `<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-dok="${esc(x.dokumen)}" ${x.ada ? 'checked' : ''} onchange="simpanIzinDokumen(${iz.id})"> ${esc(x.dokumen)} ${x.wajib ? '<span class="badge warn">wajib</span>' : '<span class="badge slate">opsional</span>'}</label>`).join('')}</div>
    <div class="divider"></div>
    <h3>Riwayat Tahap</h3>
    ${(iz.tahap_riwayat || []).map(r => `<div class="list-row"><div class="grow"><b>${esc(IZIN_STEP_LABEL_FE[r.tahap] || r.tahap)}</b><div class="meta">${fmtTgl(r.tanggal)} • oleh ${esc(r.oleh || '-')} ${r.catatan ? ' • ' + esc(r.catatan) : ''}</div></div></div>`).join('') || '<p class="muted">Belum ada riwayat.</p>'}
  </div>
  <div class="card anim-in-3">
    <div class="card-head"><h3>Pengawasan Pelaksanaan Izin</h3><span class="badge slate">${iz.status === 'BERJALAN' || iz.status === 'SELESAI' ? 'aktif' : 'belum berjalan'}</span></div>
    <p class="muted small">Dicatat saat izin berjalan: tiket berangkat/pulang, laporan pelaksanaan; bila melanggar tanpa alasan sah, izin dapat dibatalkan/dicabut.</p>
    <div class="form-grid noprint">
      <div><label>Tiket berangkat</label><input id="izTiketBr" value="${esc(iz.tiket_berangkat || '')}" placeholder="cth: GA-123, 10 Des 2026"></div>
      <div><label>Tiket pulang</label><input id="izTiketPl" value="${esc(iz.tiket_pulang || '')}" placeholder="cth: GA-124, 12 Des 2026"></div>
    </div>
    <label class="noprint">Laporan pelaksanaan izin</label><textarea id="izLapPel" rows="3" class="noprint" placeholder="Hasil pengawasan: kepatuhan, keberangkatan/kepulangan, temuan…">${esc(iz.laporan_pelaksanaan || '')}</textarea>
    <p class="noprint"><button class="primary sm" onclick="simpanPengawasanIzin(${iz.id})">Simpan Pengawasan Pelaksanaan</button> <button class="ghost sm" onclick="cetakLaporanPengawasanILN(${iz.id})">🖨 Cetak Laporan Pengawasan ILN</button></p>
  </div>`;
}
async function simpanIzinDokumen(izinId) {
  const boxes = document.querySelectorAll('#izinDokList input[type=checkbox]');
  const checklist = [...boxes].map(b => ({ dokumen: b.dataset.dok, ada: b.checked ? 1 : 0 }));
  try { await api('/api/izin/' + izinId, { method: 'PUT', body: JSON.stringify({ dokumen_checklist: checklist }) }); toast('Checklist dokumen tersimpan.'); }
  catch (e) { toast(e.message, 'err'); }
}
function openIzinLangkahModal(izinId, tahap) {
  const label = IZIN_STEP_LABEL_FE[tahap] || tahap;
  const butuhPejabat = ['TPP_BAPAS', 'DISETUJUI', 'SK_DITERBITKAN', 'DITOLAK'].includes(tahap);
  openModal('Lanjut ke: ' + label,
    `<form id="izLangkahForm" onsubmit="event.preventDefault(); submitIzinLangkah(${izinId}, '${tahap}')">
      ${butuhPejabat ? '<p class="hint">Tahap ini diputuskan pejabat berwenang (Kepala Bapas / Kasi) — dicatat atas nama Anda sebagai keputusan pejabat.</p>' : ''}
      ${tahap === 'SK_DITERBITKAN' ? `<label>Nomor surat izin <span class="req">*</span></label><input id="mIzNoSurat" placeholder="cth: IZIN-001/XII/2026" required><p class="hint">SK diterbitkan Kepala Bapas.</p>` : ''}
      <label>Catatan tahap</label><textarea id="mIzCatatan" rows="2" placeholder="cth: TPP Bapas menyetujui, 2 Des 2026"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('izLangkahForm').requestSubmit()">Simpan Tahap</button>`);
}
async function submitIzinLangkah(izinId, tahap) {
  const body = { tahap, catatan: ($('#mIzCatatan') ? $('#mIzCatatan').value.trim() : '') };
  const noSurat = $('#mIzNoSurat'); if (noSurat) body.no_surat_izin = noSurat.value.trim();
  const penetapan = $('#mIzPenetapan'); if (penetapan) body.penetapan_oleh = penetapan.value;
  try { await api('/api/izin/' + izinId + '/langkah', { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Izin maju ke tahap: ' + (IZIN_STEP_LABEL_FE[tahap] || tahap)); show('izin', izinId); }
  catch (e) { toast(e.message, 'err'); }
}
function batalkanIzin(izinId) {
  confirmModal('Batalkan / Cabut Izin', 'Batalkan izin ini? Alasan pembatalan akan dicatat (mis. klien melanggar syarat selama izin).', 'Batalkan Izin', async () => {
    try { await api('/api/izin/' + izinId + '/langkah', { method: 'PUT', body: JSON.stringify({ tahap: 'DIBATALKAN', catatan: 'Izin dibatalkan — melanggar syarat selama izin' }) }); toast('Izin dibatalkan.'); show('izin', izinId); }
    catch (e) { toast(e.message, 'err'); }
  });
}
async function simpanPengawasanIzin(izinId) {
  const body = { tiket_berangkat: $('#izTiketBr').value.trim(), tiket_pulang: $('#izTiketPl').value.trim(), laporan_pelaksanaan: $('#izLapPel').value.trim() };
  try { await api('/api/izin/' + izinId + '/pengawasan', { method: 'POST', body: JSON.stringify(body) }); toast('Pengawasan pelaksanaan izin tersimpan.'); }
  catch (e) { toast(e.message, 'err'); }
}
async function cetakSuratPermohonanIzin(izinId) {
  try {
    const iz = await api('/api/izin/' + izinId);
    const k = await api('/api/klien/' + iz.klien_id);
    cetakV16('SURAT PERMOHONAN ' + (iz.jenis === 'LUAR_KOTA' ? 'IZIN KE LUAR KOTA' : 'IZIN KE LUAR NEGERI'), 'Lampiran PAS-05/2026 Bab III.D • ' + INST.nama,
      kopKlienHTML(k) + `<table class="print-table"><tbody>
      <tr><td>Jenis izin</td><td><b>${IZIN_JENIS_LABEL[iz.jenis]}</b> (izin ke-${iz.izin_ke})</td></tr>
      <tr><td>Tujuan</td><td>${esc(iz.tujuan)}</td></tr>
      <tr><td>Alasan / kepentingan</td><td>${esc(iz.alasan || '-')}</td></tr>
      <tr><td>Berangkat – pulang</td><td>${fmtTgl(iz.tgl_berangkat)} – ${fmtTgl(iz.tgl_pulang)}</td></tr>
      <tr><td>Tanggal permohonan</td><td>${fmtTgl(iz.tgl_permohonan)}</td></tr></tbody></table>
      <p>Dengan ini saya mengajukan permohonan ${iz.jenis === 'LUAR_KOTA' ? 'izin ke luar kota' : 'izin ke luar negeri'} sebagaimana tersebut di atas. Saya menyatakan tidak akan melarikan diri dan tidak akan melanggar hukum selama izin, serta bersedia dibimbing dan diawasi oleh Bapas.</p>
      <h3>Dokumen terlampir</h3><ol>${(iz.dokumen_checklist || []).map(x => `<li>${esc(x.dokumen)} ${x.ada ? '✓' : '(belum ada)'}</li>`).join('')}</ol>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakSuratIzin(izinId) {
  try {
    const iz = await api('/api/izin/' + izinId);
    const k = await api('/api/klien/' + iz.klien_id);
    cetakV16('SURAT ' + (iz.jenis === 'LUAR_KOTA' ? 'IZIN KE LUAR KOTA' : 'IZIN KE LUAR NEGERI'), INST.nama,
      kopKlienHTML(k) + `<table class="print-table"><tbody>
      <tr><td>Nomor surat izin</td><td><b>${esc(iz.no_surat_izin || '-')}</b></td></tr>
      <tr><td>Tanggal surat</td><td>${fmtTgl(iz.tgl_surat_izin)}</td></tr>
      <tr><td>Ditetapkan oleh</td><td>${iz.penetapan_oleh === 'MENTERI' ? 'Menteri Imigrasi dan Pemasyarakatan' : iz.penetapan_oleh === 'DIRJENPAS' ? 'Direktur Jenderal Pemasyarakatan' : 'Kepala ' + INST.nama}</td></tr>
      <tr><td>Tujuan</td><td>${esc(iz.tujuan)}</td></tr>
      <tr><td>Berangkat – pulang</td><td>${fmtTgl(iz.tgl_berangkat)} – ${fmtTgl(iz.tgl_pulang)}</td></tr></tbody></table>
      <p>Klien tersebut di atas diizinkan bepergian sebagaimana dimaksud, dengan ketentuan tetap mematuhi syarat umum dan syarat khusus pembimbingan serta melapor kembali kepada PK setelah pulang. Pelanggaran terhadap ketentuan ini dapat berakibat pembatalan/pencabutan izin.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakLaporanPengawasanILN(izinId) {
  try {
    const iz = await api('/api/izin/' + izinId);
    const k = await api('/api/klien/' + iz.klien_id);
    cetakV16('LAPORAN HASIL PENGAWASAN KLIEN IZIN KELUAR NEGERI', 'Lampiran PAS-05/2026 butir 31 • ' + INST.nama,
      kopKlienHTML(k) + `<h3>Pendahuluan</h3><p>Pengawasan pelaksanaan ${IZIN_JENIS_LABEL[iz.jenis]} ke ${esc(iz.tujuan)} (${fmtTgl(iz.tgl_berangkat)} – ${fmtTgl(iz.tgl_pulang)}), surat izin ${esc(iz.no_surat_izin || '-')}.</p>
      <h3>Pelaksanaan</h3><p>Pengamatan, wawancara, dan koordinasi selama izin. Tiket berangkat: ${esc(iz.tiket_berangkat || '-')}. Tiket pulang: ${esc(iz.tiket_pulang || '-')}.</p>
      <h3>Hasil</h3><p>${esc(iz.laporan_pelaksanaan || 'Belum ada laporan pelaksanaan.')}</p>
      <h3>Simpulan &amp; Saran</h3><p>....................................................................................................................................</p>
      <p class="muted small">Lampiran: dokumentasi + tiket berangkat/pulang.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Pengawasan (jenis + 5 langkah) ---------- */
const PNG = { jenis: '', status: '', q: '' };
const LANGKAH_PENGAWASAN_FE = [
  ['persiapan', 'Persiapan', 'langkah_persiapan', 'langkah_persiapan_tgl'],
  ['lapangan', 'Pelaksanaan lapangan', 'langkah_lapangan', 'langkah_lapangan_tgl'],
  ['pencatatan', 'Pencatatan & evaluasi', 'langkah_pencatatan', 'langkah_pencatatan_tgl'],
  ['pelaporan', 'Pelaporan & tindak lanjut', 'langkah_pelaporan', 'langkah_pelaporan_tgl'],
  ['monitoring', 'Monitoring & pembinaan lanjutan', 'langkah_monitoring', 'langkah_monitoring_tgl'],
];
const DOK_PENGAWASAN = [['rencana_pengawasan', 'Rencana Pengawasan'], ['berita_acara_kunjungan', 'Berita Acara Kunjungan'], ['catatan_hasil', 'Catatan Hasil Pengawasan'], ['laporan_pengawasan', 'Laporan Pengawasan'], ['laporan_monitoring', 'Laporan Monitoring']];
async function renderPengawasan(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Pengawasan</h2><p class="muted" style="margin:0">Form tersendiri untuk program PB/CB/CMB/Diversi dan lainnya — tidak digabung Assign Layanan. Jenis: Berkala/Insidentil/Berbasis Risiko/Terpadu; prosedur 5 langkah, status berubah otomatis.</p></div>
    ${can(['PK', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASI', 'ADMIN_TU']) ? '<button class="gold" onclick="openPengawasanModal()">+ Buat Pengawasan</button>' : ''}</div>
    <div class="toolbar">
      <select onchange="PNG.jenis=this.value; loadPengawasanList()"><option value="">Semua jenis</option>${['Berkala', 'Insidentil', 'Berbasis Risiko', 'Terpadu'].map(j => `<option>${j}</option>`).join('')}</select>
      <select onchange="PNG.status=this.value; loadPengawasanList()"><option value="">Semua status</option><option>Aktif</option><option>Selesai</option></select>
    </div>
    <div id="pngList">${skeletonSection('daftar')}</div>
  </div>`;
  loadPengawasanList();
}
const PROGRAM_PENGAWASAN_FE = [['PB', 'PB — Pembebasan Bersyarat'], ['CB', 'CB — Cuti Bersyarat'],
  ['CMB', 'CMB — Cuti Menjelang Bebas'], ['DIVERSI', 'Diversi Anak'], ['ASIMILASI', 'Asimilasi'],
  ['PENGAWASAN', 'Pidana Pengawasan'], ['KERJA_SOSIAL', 'Pidana Kerja Sosial'],
  ['AFTER_CARE', 'After Care'], ['LAINNYA', 'Lainnya']];
function openPengawasanModal() {
  openModal('Buat Pengawasan',
    `<form id="pengawasanForm" onsubmit="event.preventDefault(); submitPengawasan()">
      ${klienPickerHTML('pngKlien', 'Klien terdaftar <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <div class="form-grid">
        <div><label>Program yang diawasi <span class="req">*</span></label><select id="mPngProgram">${PROGRAM_PENGAWASAN_FE.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        <div><label>Jenis pengawasan <span class="req">*</span></label><select id="mPngJenis">${['Berkala', 'Insidentil', 'Berbasis Risiko', 'Terpadu'].map(j => `<option>${j}</option>`).join('')}</select></div>
        <div><label>PK pengawas <span class="req">*</span></label><select id="mPngPk"><option value="">— Pilih PK —</option>${PKLIST.map(p => `<option value="${p.id}" ${ME && String(ME.id) === String(p.id) ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select></div>
        <div><label>Tanggal mulai pengawasan <span class="req">*</span></label><input id="mPngMulai" type="date" value="${todayISO(0)}"></div>
        <div><label>Tanggal akhir pengawasan <span class="req">*</span></label><input id="mPngAkhir" type="date"></div>
      </div>
      <label>Judul pengawasan</label><input id="mPngJudul" placeholder="Kosongkan — terisi otomatis dari jenis + program">
      <label>Hasil pengawasan</label><textarea id="mPngHasil" rows="3" placeholder="Hasil pengawasan awal (bisa dilengkapi sesudah pelaksanaan)"></textarea>
      <p class="hint">Risiko pengawasan mengikuti isian daftar Sidang TPP terakhir klien. Pengawasan terpantau di Monitoring; status berubah otomatis mengikuti 5 langkah pelaksanaan.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pengawasanForm').requestSubmit()">Simpan Pengawasan</button>`);
}
async function submitPengawasan() {
  const kid = pickedKlien('pngKlien');
  if (!kid) { toast('Klien wajib dipilih.', 'err'); return; }
  const body = {
    klien_id: Number(kid), program: $('#mPngProgram').value,
    jenis_pengawasan: $('#mPngJenis').value, pk_id: Number($('#mPngPk').value) || null,
    tgl_mulai: $('#mPngMulai').value || null, tgl_akhir: $('#mPngAkhir').value || null,
    judul: $('#mPngJudul').value.trim() || null,
    hasil_pengawasan: $('#mPngHasil').value.trim() || null,
  };
  try {
    await api('/api/pengawasan', { method: 'POST', body: JSON.stringify(body) });
    closeModal(); toast('Pengawasan dibuat.'); loadPengawasanList();
  } catch (e) { toast(e.message, 'err'); }
}
async function loadPengawasanList() {
  const el = $('#pngList'); if (!el) return;
  el.innerHTML = skeletonSection('daftar'); // v2.05
  const qs = new URLSearchParams();
  if (PNG.jenis) qs.set('jenis_pengawasan', PNG.jenis);
  if (PNG.status) qs.set('status', PNG.status);
  try {
    const d = await api('/api/pengawasan' + (qs.toString() ? '?' + qs.toString() : ''));
    const rows = Array.isArray(d) ? d : (d.rows || []);
    if (!rows.length) { el.innerHTML = emptyState('🛡', 'Belum ada kegiatan pengawasan', 'Buat pengawasan lewat tombol Buat Pengawasan di menu ini.'); return; }
    el.innerHTML = rows.map(p => {
      const done = LANGKAH_PENGAWASAN_FE.filter(([, , col]) => p[col] === 'Selesai').length;
      return `<div class="list-row"><div class="grow"><b>${esc(p.judul || 'Pengawasan ' + p.jenis_pengawasan)}</b> <span class="badge info">${esc(p.jenis_pengawasan)}</span> ${p.risiko_saat ? risikoBadge(p.risiko_saat) : ''} <span class="badge ${p.status === 'Selesai' ? 'slate' : ''}">${esc(p.status)}</span>
      <div class="meta"><button class="linklike" onclick="show('profil',${p.klien_id})">${esc(p.klien_nama)}</button>${p.program ? ' • Program: ' + esc(programLabel(p.program)) : ''} • PK pengawas: ${esc(p.pk_nama || '-')} • ${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_akhir || p.tgl_selesai)}</div>
      ${p.catatan_hasil ? `<div class="meta">Hasil: ${esc(p.catatan_hasil)}</div>` : ''}
      <div class="progress" style="max-width:320px"><i style="width:${done / 5 * 100}%"></i></div><div class="meta">Prosedur 5 langkah: ${done}/5 selesai</div></div>
      <div class="btn-row"><button class="primary sm" onclick="openPengawasanDetailModal(${p.id})">Kelola 5 Langkah →</button></div></div>`;
    }).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat pengawasan: ${esc(e.message)}</div>`; }
}
async function openPengawasanDetailModal(id) {
  let p;
  try { p = await api('/api/pengawasan/' + id); } catch (e) { toast(e.message, 'err'); return; }
  openModal('Pengawasan — ' + (p.judul || p.jenis_pengawasan),
    `<p class="muted small">${esc(p.klien_nama || ('Klien ID ' + p.klien_id))}${p.program ? ' • Program: ' + esc(programLabel(p.program)) : ''} • ${esc(p.jenis_pengawasan)}${p.risiko_saat ? ' • Risiko ' + esc(p.risiko_saat) : ''} • Periode ${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_akhir || p.tgl_selesai)} • Status: <b>${esc(p.status)}</b></p>
    <div class="section-label" style="margin-top:0">Prosedur 5 langkah (berurutan)</div>
    ${LANGKAH_PENGAWASAN_FE.map(([key, label, col, colTgl]) => `<div class="list-row"><div class="grow"><b>${label}</b><div class="meta">${p[col] === 'Selesai' ? 'Selesai ' + fmtTgl(p[colTgl]) : 'Belum selesai'}</div></div>${p[col] === 'Selesai' ? '<span class="badge">✓ Selesai</span>' : `<button class="primary sm" onclick="selesaikanLangkahPengawasan(${p.id}, '${key}')">Tandai Selesai</button>`}</div>`).join('')}
    <div class="section-label">Dokumen output pengawasan</div>
    ${DOK_PENGAWASAN.map(([f, label]) => `<label>${label}</label><textarea id="pngDok_${f}" rows="2" placeholder="Isi ${label.toLowerCase()}…">${esc(p[f] || '')}</textarea>`).join('')}
    <p><button class="ghost sm" onclick="simpanDokPengawasan(${p.id})">Simpan Dokumen Output</button> <button class="ghost sm" onclick="cetakLaporanPengawasan(${p.id})">🖨 Cetak Laporan Pengawasan Klien Ini</button></p>
    <p class="hint">Status pengawasan berubah otomatis: Selesai begitu 5 langkah selesai.</p>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button>`);
}
async function selesaikanLangkahPengawasan(id, langkah) {
  try { await api('/api/pengawasan/' + id + '/langkah', { method: 'PUT', body: JSON.stringify({ langkah }) }); toast('Langkah selesai.'); closeModal(); loadPengawasanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function simpanDokPengawasan(id) {
  const body = {};
  for (const [f] of DOK_PENGAWASAN) { const el = document.getElementById('pngDok_' + f); if (el) body[f] = el.value.trim(); }
  try { await api('/api/pengawasan/' + id, { method: 'PUT', body: JSON.stringify(body) }); toast('Dokumen output pengawasan tersimpan.'); }
  catch (e) { toast(e.message, 'err'); }
}
async function cetakLaporanPengawasan(id) {
  try {
    const p = await api('/api/pengawasan/' + id);
    const k = await api('/api/klien/' + p.klien_id);
    cetakV16('LAPORAN PENGAWASAN', 'PAS-05/2026 Bab III • ' + INST.nama,
      kopKlienHTML(k) + `<table class="print-table"><tbody>
      <tr><td>Jenis pengawasan</td><td><b>${esc(p.jenis_pengawasan)}</b>${p.risiko_saat ? ' • Risiko ' + esc(p.risiko_saat) : ''}</td></tr>
      <tr><td>Judul</td><td>${esc(p.judul || '-')}</td></tr>
      ${p.program ? `<tr><td>Program yang diawasi</td><td><b>${esc(programLabel(p.program))}</b></td></tr>` : ''}
      <tr><td>Periode</td><td>${fmtTgl(p.tgl_mulai)} – ${fmtTgl(p.tgl_akhir || p.tgl_selesai)}</td></tr>
      ${p.catatan_hasil ? `<tr><td>Hasil pengawasan</td><td>${esc(p.catatan_hasil)}</td></tr>` : ''}
      <tr><td>Status</td><td>${esc(p.status)}</td></tr></tbody></table>
      <h3>Prosedur 5 langkah</h3><ol>${LANGKAH_PENGAWASAN_FE.map(([, label, col, colTgl]) => `<li>${label}: ${p[col] === 'Selesai' ? 'Selesai ' + fmtTgl(p[colTgl]) : 'Belum selesai'}</li>`).join('')}</ol>
      ${DOK_PENGAWASAN.map(([f, label]) => `<h3>${label}</h3><p>${esc(p[f] || '—')}</p>`).join('')}`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Fase Pembimbingan & Penilaian Ulang (1/4–3/4) ---------- */
let TAHAP_KLIEN = null;
async function renderTahap(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Fase Pembimbingan &amp; Penilaian Ulang</h2><p class="muted" style="margin:0">Fase pembimbingan: Awal (0–1/4) → Lanjutan (1/4–3/4) → Akhir (3/4–selesai). Tiap pergantian fase wajib Litmas/penilaian kembali + klasifikasi risiko baru + Sidang TPP. Di fase akhir: matriks program pengakhiran ditentukan Sidang TPP.</p></div></div>
    <div class="section-label" style="margin-top:0">⚠ Transisi tahap jatuh tempo (batas 1/4 atau 3/4 sudah lewat, belum ada transisi selesai)</div>
    <div id="transisiJatuhTempo">${skeletonSection('daftar')}</div>
    <div class="divider"></div>
    ${klienPickerHTML('thKlien', 'Pilih klien untuk melihat tahap & riwayat re-assessment', 'terdaftar_pembimbingan')}
    <p><button class="ghost" onclick="loadTahapKlien()">Tampilkan Tahap Klien</button></p>
    <div id="tahapDetail"></div>
  </div>`;
  try {
    const rows = await api('/api/transisi-jatuh-tempo');
    const el = $('#transisiJatuhTempo');
    if (!rows.length) { el.innerHTML = '<p class="muted small">Tidak ada transisi jatuh tempo. Bagus — semua tahap masih dalam jadwalnya.</p>'; }
    else el.innerHTML = rows.map(r => `<div class="list-row"><div class="grow"><b>${esc(r.klien_nama)}</b> <span class="muted">• ${esc(noRegTampil(r))} • ${programLabel(r.jenis_program)}</span><div class="meta">Tahap ${esc(r.tahap_saat_ini)} → ${esc(r.tahap_berikutnya)} • Batas ${fmtTgl(r.batas_tahap)} • Periode ${fmtTgl(r.tgl_mulai)} – ${fmtTgl(r.tgl_akhir)}</div></div><button class="primary sm" onclick="ajukanTransisiCepat(${r.klien_id}, '${r.tahap_berikutnya}')">Ajukan Transisi →</button></div>`).join('');
  } catch (e) { const el = $('#transisiJatuhTempo'); if (el) el.innerHTML = `<div class="alert">Gagal memuat: ${esc(e.message)}</div>`; }
}
async function ajukanTransisiCepat(klienId, tahapKe) {
  try { const d = await api('/api/klien/' + klienId + '/transisi-tahap', { method: 'POST', body: JSON.stringify({ tahap_ke: tahapKe }) }); toast('Transisi ke ' + tahapKe + ' diajukan — lengkapi re-assessment & Sidang TPP.'); if (CUR_VIEW !== 'tahap') return; renderTahap($('#appView')); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadTahapKlien() {
  const el = $('#tahapDetail'); if (!el) return;
  const kid = pickedKlien('thKlien');
  if (!kid) { el.innerHTML = '<p class="muted small">Pilih klien dulu (Cari → pilih dari daftar).</p>'; return; }
  el.innerHTML = skeletonSection('daftar'); // v2.05
  try {
    const d = await api('/api/klien/' + kid + '/tahap');
    TAHAP_KLIEN = { id: Number(kid), ...d };
    const labelTahap = { AWAL: 'Tahap Awal (0–1/4)', LANJUTAN: 'Tahap Lanjutan (1/4–3/4)', AKHIR: 'Tahap Akhir (3/4–selesai)' };
    el.innerHTML = `
    <div class="grid" style="margin-top:6px">
      <div class="stat"><div class="stat-icon">${ico('clock', 20)}</div><b>${d.tahap ? esc(labelTahap[d.tahap] || d.tahap) : '—'}</b><span>Tahap Bimbingan (kalender)</span><div class="stat-sub">Periode ${fmtTgl(d.tgl_mulai)} – ${fmtTgl(d.tgl_akhir)}${d.tahap_tpp ? `<br>Disetujui TPP: ${esc(labelTahap[d.tahap_tpp.tahap] || d.tahap_tpp.tahap)} (${fmtTgl(d.tahap_tpp.tanggal)})` : ''}</div></div>
      <div class="stat"><div class="stat-icon">${ico('cal', 20)}</div><b>${fmtTgl(d.batas_seperempat)}</b><span>Batas 1/4 masa bimbingan</span><div class="stat-sub">Batas 3/4: ${fmtTgl(d.batas_tigaperempat)}</div></div>
      <div class="stat accent-gold"><div class="stat-icon">${ico('check', 20)}</div><b>${d.tahap_berikutnya ? esc(labelTahap[d.tahap_berikutnya] || d.tahap_berikutnya) : '—'}</b><span>Tahap berikutnya</span><div class="stat-sub">${d.perlu_transisi ? '<span class="badge danger">Batas sudah lewat — wajib re-assessment</span>' : d.batas_tahap_berikutnya ? 'Batas: ' + fmtTgl(d.batas_tahap_berikutnya) : 'Sudah tahap akhir'}</div></div>
    </div>
    <div class="btn-row" style="margin-top:12px">
      ${d.tahap_berikutnya ? `<button class="primary sm" onclick="openTransisiModal(${kid}, '${d.tahap_berikutnya}')">+ Ajukan Transisi ke ${esc(labelTahap[d.tahap_berikutnya] || d.tahap_berikutnya)}</button>` : ''}
      <button class="ghost sm" onclick="openKlasifikasiModal(${kid})">+ Catat Klasifikasi Risiko</button>
      ${d.tahap === 'AKHIR' ? `<button class="gold sm" onclick="openMatriksModal(${kid})">+ Susun Matriks Program Pengakhiran</button>` : ''}
    </div>
    <div class="divider"></div>
    <h3>Riwayat Transisi Tahap</h3>
    ${(d.transisi || []).length ? d.transisi.map(t => `<div class="list-row"><div class="grow"><b>${esc(t.tahap_dari)} → ${esc(t.tahap_ke)}</b> <span class="badge ${t.status === 'SELESAI' ? '' : 'warn'}">${esc(t.status)}</span><div class="meta">${fmtTgl(t.tgl_transisi)}${t.catatan ? ' • ' + esc(t.catatan) : ''}</div></div>${t.status !== 'SELESAI' ? `<button class="primary sm" onclick="openLengkapiTransisiModal(${t.id})">Lengkapi Re-assessment / TPP →</button>` : ''}</div>`).join('') : '<p class="muted small">Belum ada transisi tahap.</p>'}
    <h3>Riwayat Klasifikasi Risiko (re-assessment fase)</h3>
    ${(d.klasifikasi_terakhir || []).length ? `<div class="table-wrap"><table><thead><tr><th>Tahap</th><th>Tingkat</th><th>Tanggal</th><th>Catatan</th></tr></thead><tbody>${d.klasifikasi_terakhir.map(c => `<tr><td>${esc(c.tahap)}</td><td>${risikoBadge(c.tingkat)}</td><td>${fmtTgl(c.tgl_klasifikasi)}</td><td class="small">${esc(c.catatan || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Belum ada klasifikasi risiko — klasifikasi pertama dibuat saat re-assessment.</p>'}
    <div id="matriksList">${skeletonSection('daftar')}</div>`;
    loadMatriksList(kid);
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat tahap: ${esc(e.message)}</div>`; }
}
async function loadMatriksList(kid) {
  const el = $('#matriksList'); if (!el) return;
  try {
    const rows = await api('/api/klien/' + kid + '/program-pengakhiran');
    if (!rows.length) { el.innerHTML = ''; return; } // v2.05 skeleton dibersihkan
    el.innerHTML = `<div class="divider"></div><h3>Matriks Program Pengakhiran</h3>` + rows.map(m => `<div class="list-row"><div class="grow"><b>Status: ${esc(m.status)}</b><div class="meta">${(m.matriks || []).map(x => esc(typeof x === 'string' ? x : (x.program || x.nama || JSON.stringify(x)))).join(' • ')}</div>${m.keputusan_tpp ? `<div class="meta">Keputusan TPP: ${esc(m.keputusan_tpp)}</div>` : ''}</div>${m.status === 'DISUSUN' || m.status === 'DIAJUKAN_TPP' ? `<button class="ghost sm" onclick="openMatriksKeputusanModal(${m.id})">Keputusan TPP →</button>` : ''}</div>`).join('');
  } catch (e) { el.innerHTML = ''; /* abaikan; skeleton v2.05 dibersihkan */ }
}
// v1.95 — klasifikasi fase = riwayat re-assessment saja; terisi awal
// dari risiko daftar Sidang TPP terakhir dan tidak mengubah badge.
function opsiRisikoKlasifikasiHTML(kosongLabel) {
  const kini = (TAHAP_KLIEN && TAHAP_KLIEN.asesmen_risiko) || '';
  return (kosongLabel ? `<option value="">${kosongLabel}</option>` : '')
    + ['Rendah', 'Sedang', 'Tinggi'].map(r => `<option ${kini === r ? 'selected' : ''}>${r}</option>`).join('');
}
function openTransisiModal(kid, tahapKe) {
  openModal('Ajukan Transisi Tahap → ' + tahapKe,
    `<form id="trForm" onsubmit="event.preventDefault(); submitTransisi(${kid}, '${tahapKe}')">
      <p class="hint">Transisi tahap diawali Litmas re-assessment + klasifikasi risiko baru, lalu dibahas di Sidang TPP. Bila Litmas & klasifikasi sudah siap, isi langsung (satu langkah); bila belum, ajukan dulu lalu lengkapi dari daftar riwayat.</p>
      <label>Litmas re-assessment (opsional — pilih Litmas yang sudah ada)</label><select id="mTrLitmas"><option value="">— Belum ada / buat Litmas dulu —</option></select>
      <label>Klasifikasi risiko re-assessment (opsional)</label><select id="mTrTingkat">${opsiRisikoKlasifikasiHTML('— Belum diklasifikasi —')}</select>
      <label>Sidang TPP tahap (opsional)</label><select id="mTrSidang"><option value="">— Belum ada sidang —</option></select>
      <label>Catatan</label><textarea id="mTrCatatan" rows="2" placeholder="cth: Hasil tahap awal: klien patuh, risiko menurun"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('trForm').requestSubmit()">Ajukan Transisi</button>`);
  muatLitmasSidangOptions(kid);
}
async function muatLitmasSidangOptions(kid) {
  try {
    const k = await api('/api/klien/' + kid);
    const selL = $('#mTrLitmas'), selS = $('#mTrSidang');
    if (selL && k.litmas) selL.innerHTML = '<option value="">— Belum ada / buat Litmas dulu —</option>' + k.litmas.map(l => `<option value="${l.id}">${esc(l.no_permintaan || 'Litmas #' + l.id)} — ${esc(l.jenis_litmas || '')} (${esc(l.status)})</option>`).join('');
    if (selS) {
      const sid = await api('/api/sidang');
      const rows = Array.isArray(sid) ? sid : (sid.rows || []);
      selS.innerHTML = '<option value="">— Belum ada sidang —</option>' + rows.map(s => `<option value="${s.id}">${esc(s.no_sidang || 'Sidang #' + s.id)} — ${fmtTgl(s.tanggal)} (${esc(s.status)})</option>`).join('');
    }
  } catch (e) { /* abaikan */ }
}
async function submitTransisi(kid, tahapKe) {
  const body = { tahap_ke: tahapKe, catatan: $('#mTrCatatan').value.trim() };
  const lit = $('#mTrLitmas').value; if (lit) body.litmas_id = Number(lit);
  const ting = $('#mTrTingkat').value; if (ting) body.tingkat = ting;
  const sid = $('#mTrSidang').value; if (sid) body.sidang_tpp_id = Number(sid);
  try { const d = await api('/api/klien/' + kid + '/transisi-tahap', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Transisi diajukan — status: ' + d.status + (d.status === 'SELESAI' ? ' (transisi tercatat sebagai riwayat yang disetujui TPP; tahap kalender tidak berubah).' : ' (lengkapi re-assessment & TPP dari daftar riwayat).')); loadTahapKlien(); }
  catch (e) { toast(e.message, 'err'); }
}
function openLengkapiTransisiModal(transisiId) {
  openModal('Lengkapi Transisi — Re-assessment & Sidang TPP',
    `<form id="trLengkapForm" onsubmit="event.preventDefault(); submitLengkapiTransisi(${transisiId})">
      <p class="hint">Langkah 1: Litmas re-assessment + klasifikasi baru. Langkah 2: pilih Sidang TPP tahap.</p>
      <label>Litmas re-assessment</label><select id="mTrLLitmas"><option value="">— Pilih Litmas —</option></select>
      <label>Klasifikasi risiko re-assessment <span class="req">*</span></label><select id="mTrLTingkat">${opsiRisikoKlasifikasiHTML('— Pilih —')}</select>
      <label>Catatan klasifikasi</label><input id="mTrLCatatan" placeholder="cth: Risiko sedang — pengawasan lebih intensif">
      <label>Sidang TPP tahap (isi bila re-assessment sudah selesai)</label><select id="mTrLSidang"><option value="">— Belum ada sidang —</option></select>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('trLengkapForm').requestSubmit()">Simpan</button>`);
  const kid = TAHAP_KLIEN ? TAHAP_KLIEN.id : null;
  if (kid) muatLitmasSidangOptionsLengkap(kid);
}
async function muatLitmasSidangOptionsLengkap(kid) {
  try {
    const k = await api('/api/klien/' + kid);
    const selL = $('#mTrLLitmas'), selS = $('#mTrLSidang');
    if (selL && k.litmas) selL.innerHTML = '<option value="">— Pilih Litmas —</option>' + k.litmas.map(l => `<option value="${l.id}">${esc(l.no_permintaan || 'Litmas #' + l.id)} — ${esc(l.jenis_litmas || '')} (${esc(l.status)})</option>`).join('');
    if (selS) {
      const sid = await api('/api/sidang');
      const rows = Array.isArray(sid) ? sid : (sid.rows || []);
      selS.innerHTML = '<option value="">— Belum ada sidang —</option>' + rows.map(s => `<option value="${s.id}">${esc(s.no_sidang || 'Sidang #' + s.id)} — ${fmtTgl(s.tanggal)} (${esc(s.status)})</option>`).join('');
    }
  } catch (e) { /* abaikan */ }
}
async function submitLengkapiTransisi(transisiId) {
  const body = {};
  const lit = $('#mTrLLitmas').value; if (lit) body.litmas_id = Number(lit);
  const ting = $('#mTrLTingkat').value; if (ting) { body.tingkat = ting; body.catatan_klasifikasi = $('#mTrLCatatan').value.trim(); }
  const sid = $('#mTrLSidang').value; if (sid) body.sidang_tpp_id = Number(sid);
  if (!Object.keys(body).length) { toast('Isi minimal klasifikasi risiko atau sidang TPP.', 'err'); return; }
  try { const d = await api('/api/transisi-tahap/' + transisiId, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Transisi diperbarui — status: ' + d.status); loadTahapKlien(); }
  catch (e) { toast(e.message, 'err'); }
}
function openKlasifikasiModal(kid) {
  openModal('Catat Klasifikasi Risiko',
    `<form id="klForm" onsubmit="event.preventDefault(); submitKlasifikasi(${kid})">
      <div class="form-grid">
        <div><label>Tahap <span class="req">*</span></label><select id="mKlTahap"><option>AWAL</option><option>LANJUTAN</option><option>AKHIR</option></select></div>
        <div><label>Tingkat risiko re-assessment <span class="req">*</span></label><select id="mKlTingkat">${opsiRisikoKlasifikasiHTML('')}</select></div>
      </div>
      <label>Tanggal klasifikasi</label><input id="mKlTgl" type="date" value="${todayISO(0)}">
      <label>Catatan</label><textarea id="mKlCatatan" rows="2" placeholder="cth: Risiko sedang — fokus kemandirian + pengawasan lebih intensif"></textarea>
      <p class="hint">Riwayat re-assessment fase saja — badge risiko mengikuti isian daftar Sidang TPP terakhir. Rendah → fokus kemandirian; Sedang → pengawasan lebih intensif; Tinggi → pengawasan lebih ketat + bimbingan kepribadian intensif.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('klForm').requestSubmit()">Simpan Klasifikasi</button>`);
}
async function submitKlasifikasi(kid) {
  const body = { tahap: $('#mKlTahap').value, tingkat: $('#mKlTingkat').value, tgl_klasifikasi: $('#mKlTgl').value || null, catatan: $('#mKlCatatan').value.trim() };
  try { await api('/api/klien/' + kid + '/klasifikasi', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Klasifikasi risiko tercatat.'); loadTahapKlien(); }
  catch (e) { toast(e.message, 'err'); }
}
function openMatriksModal(kid) {
  openModal('Susun Matriks Program Pengakhiran',
    `<form id="mxForm" onsubmit="event.preventDefault(); submitMatriks(${kid})">
      <label>Program pengakhiran (satu per baris) <span class="req">*</span></label>
      <textarea id="mMxIsi" rows="5" placeholder="cth:&#10;Pendampingan pasca-bimbingan 3 bulan&#10;Pelatihan keterampilan lanjutan (las)&#10;Rujukan kerja ke mitra — PT Contoh&#10;Konseling keluarga bulanan" required></textarea>
      <p class="hint">Matriks dibahas di Sidang TPP yang menentukan program pengakhiran.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('mxForm').requestSubmit()">Simpan Matriks</button>`);
}
async function submitMatriks(kid) {
  const matriks = $('#mMxIsi').value.split('\n').map(s => s.trim()).filter(Boolean).map(program => ({ program }));
  if (!matriks.length) { toast('Isi minimal satu program.', 'err'); return; }
  try { await api('/api/klien/' + kid + '/program-pengakhiran', { method: 'POST', body: JSON.stringify({ matriks }) }); closeModal(); toast('Matriks program pengakhiran disusun.'); loadTahapKlien(); }
  catch (e) { toast(e.message, 'err'); }
}
function openMatriksKeputusanModal(matriksId) {
  openModal('Keputusan Sidang TPP — Program Pengakhiran',
    `<form id="mxKForm" onsubmit="event.preventDefault(); submitMatriksKeputusan(${matriksId})">
      <label>ID Sidang TPP <span class="req">*</span></label><input id="mMxSidang" type="number" placeholder="cth: 2" required>
      <label>Keputusan TPP</label><textarea id="mMxKeputusan" rows="2" placeholder="cth: Program pengakhiran disetujui: pendampingan 3 bulan + pelatihan las"></textarea>
      <label>Status</label><select id="mMxStatus"><option value="DIAJUKAN_TPP">Diajukan ke TPP</option><option value="DISETUJUI">Disetujui TPP</option><option value="DITOLAK">Ditolak TPP</option></select>
      <p class="hint">Disetujui/Ditolak dicatat Kepala Bapas / Kasi atas hasil Sidang TPP.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('mxKForm').requestSubmit()">Simpan Keputusan</button>`);
}
async function submitMatriksKeputusan(matriksId) {
  const body = { sidang_tpp_id: Number($('#mMxSidang').value), keputusan_tpp: $('#mMxKeputusan').value.trim(), status: $('#mMxStatus').value };
  try { await api('/api/program-pengakhiran/' + matriksId, { method: 'PUT', body: JSON.stringify(body) }); closeModal(); toast('Keputusan program pengakhiran tersimpan.'); loadTahapKlien(); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- Kelompok Layanan Bimbingan Integrasi ---------- */
async function renderKelompok(v) {
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>Kelompok Layanan Bimbingan Integrasi</h2><p class="muted" style="margin:0">Pengawasan berbasis masyarakat; ditetapkan SK Kepala Kanwil/Kepala Bapas.</p></div>
    <button class="gold" onclick="openKelompokModal()">+ Bentuk Kelompok</button></div>
    <div id="kelList">${skeletonSection('daftar')}</div>
  </div>`;
  try {
    const rows = await api('/api/kelompok-layanan');
    const el = $('#kelList');
    if (!rows.length) {
      el.innerHTML = emptyState('🤝', 'Belum ada Kelompok Layanan', 'Kelompok Layanan Bimbingan Integrasi belum dibentuk di ' + esc(INST.nama_singkat) + '. Bentuk kelompok pertama di sini begitu SK penetapannya terbit — data mulai kosong.');
      return;
    }
    el.innerHTML = rows.map(k => `<div class="list-row"><div class="grow"><b>${esc(k.nama)}</b> <span class="badge info">${k.tingkat === 'WILAYAH' ? 'Tingkat Wilayah' : 'Tingkat UPT Bapas'}</span><div class="meta">SK: ${esc(k.no_sk || '-')} ${k.tgl_sk ? '• ' + fmtTgl(k.tgl_sk) : ''} • Ketua: ${esc(k.ketua || '-')} • ${k.jumlah_anggota} anggota • ${k.jumlah_rapat} rapat</div></div><button class="primary sm" onclick="show('kelompok', ${k.id})">Lihat →</button></div>`).join('');
  } catch (e) { const el = $('#kelList'); if (el) el.innerHTML = `<div class="alert">Gagal memuat: ${esc(e.message)}</div>`; }
}
function openKelompokModal() {
  openModal('Bentuk Kelompok Layanan',
    `<form id="kelForm" onsubmit="event.preventDefault(); submitKelompok()">
      <div class="form-grid">
        <div><label>Tingkat <span class="req">*</span></label><select id="mKelTingkat"><option value="UPT">UPT Bapas</option><option value="WILAYAH">Wilayah</option></select></div>
        <div><label>Ketua kelompok</label><input id="mKelKetua" placeholder="cth: Lurah ${esc(instKecContoh())}"></div>
      </div>
      <label>Nama kelompok <span class="req">*</span></label><input id="mKelNama" placeholder="cth: Kelompok Layanan ${esc(instKecContoh())}" required>
      <div class="form-grid">
        <div><label>No. SK penetapan</label><input id="mKelSk" placeholder="cth: SK-001/2026"></div>
        <div><label>Tanggal SK</label><input id="mKelTglSk" type="date"></div>
      </div>
      <p class="hint">Tingkat Wilayah: unsur Kanwil Ditjenpas, Kanwil Imigrasi, Pemda, Kejati, Kodam, Polda, Bapas, Lapas/Rutan/LPKA, tokoh masyarakat/agama/adat. Tingkat UPT: Bapas, Pemda, Kejari, Kodim, Polres, Kantor Imigrasi, Lapas/Rutan/LPKA, tokoh masyarakat/agama/adat.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('kelForm').requestSubmit()">Simpan Kelompok</button>`);
}
async function submitKelompok() {
  const body = { tingkat: $('#mKelTingkat').value, nama: $('#mKelNama').value.trim(), no_sk: $('#mKelSk').value.trim(), tgl_sk: $('#mKelTglSk').value || null, ketua: $('#mKelKetua').value.trim() };
  try { const d = await api('/api/kelompok-layanan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Kelompok layanan dibentuk.'); show('kelompok', d.id); }
  catch (e) { toast(e.message, 'err'); }
}
async function renderKelompokDetail(v, id) {
  let k;
  try { k = await api('/api/kelompok-layanan/' + id); } catch (e) { v.innerHTML = `<div class="alert">Gagal memuat: ${esc(e.message)}</div>`; return; }
  v.innerHTML = `
  <div class="card anim-in-1">
    <div class="card-head"><div><h2>${esc(k.nama)}</h2><p class="muted" style="margin:0">${k.tingkat === 'WILAYAH' ? 'Tingkat Wilayah — SK Kepala Kanwil' : 'Tingkat UPT Bapas — SK Kepala Bapas'} • SK ${esc(k.no_sk || '-')} ${k.tgl_sk ? '• ' + fmtTgl(k.tgl_sk) : ''} • Ketua: ${esc(k.ketua || '-')}</p></div>
    <button class="ghost" onclick="show('kelompok', undefined, {kembali:true})">← Kembali</button></div>
    <div class="grid-2">
      <div>
        <div class="section-label" style="margin-top:0">Anggota (${(k.anggota || []).length})</div>
        ${(k.anggota || []).map(a => `<div class="list-row"><div class="grow"><b>${esc(a.unsur)}</b> — ${esc(a.nama_anggota || '-')}<div class="meta">${esc(a.peran || '')} ${a.kontak ? '• ' + esc(a.kontak) : ''}</div></div></div>`).join('') || '<p class="muted small">Belum ada anggota.</p>'}
        <p><button class="primary sm" onclick="openAnggotaModal(${k.id})">+ Tambah Anggota</button></p>
      </div>
      <div>
        <div class="section-label" style="margin-top:0">Rapat Berkala (${(k.rapat || []).length})</div>
        ${(k.rapat || []).map(r => `<div class="list-row"><div class="grow"><b>${fmtTgl(r.tanggal)}</b><div class="meta">Agenda: ${esc(r.agenda || '-')}</div><div class="meta">Hasil: ${esc(r.hasil || '-')}</div></div></div>`).join('') || '<p class="muted small">Belum ada rapat.</p>'}
        <p><button class="primary sm" onclick="openRapatModal(${k.id})">+ Catat Rapat</button></p>
      </div>
    </div>
  </div>
  <div class="card anim-in-2">
    <div class="card-head"><h3>Info Keberadaan Klien (berjenjang: kelurahan → kecamatan → kota)</h3><button class="primary sm" onclick="openInfoKlienModal(${k.id})">+ Catat Info Klien</button></div>
    ${(k.info_klien || []).map(i => `<div class="list-row"><div class="grow"><b>${esc(i.klien_nama)}</b> <span class="badge info">${esc(i.tingkat_info)}</span><div class="meta">${fmtTgl(i.tgl_lapor)} • ${esc(i.keterangan || '-')}</div></div></div>`).join('') || '<p class="muted small">Belum ada info keberadaan klien dari kelompok ini.</p>'}
    <p class="hint">Tugas kelompok: koordinasi pengawasan, rapat berkala, pengawasan gabungan, pertukaran data, pengumpulan info keberadaan klien berjenjang, saran pelaksanaan pengawasan, dan laporan ke Ketua Kelompok.</p>
  </div>`;
}
function openAnggotaModal(kelId) {
  openModal('Tambah Anggota Kelompok',
    `<form id="angForm" onsubmit="event.preventDefault(); submitAnggota(${kelId})">
      <label>Unsur <span class="req">*</span></label><input id="mAngUnsur" list="unsurList" placeholder="cth: Lurah / Babinsa / Babinkamtibmas / Tokoh Masyarakat" required>
      <datalist id="unsurList"><option>Lurah</option><option>Kepala Desa</option><option>RT</option><option>RW</option><option>Babinsa</option><option>Babinkamtibmas</option><option>Tokoh Masyarakat</option><option>Tokoh Agama</option><option>Kelompok Peduli Pemasyarakatan</option></datalist>
      <label>Nama anggota</label><input id="mAngNama">
      <label>Peran dalam kelompok</label><input id="mAngPeran" placeholder="cth: Ketua / Sekretaris / Anggota">
      <label>Kontak</label><input id="mAngKontak" data-no-hp placeholder="No. HP / alamat">
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('angForm').requestSubmit()">Simpan Anggota</button>`);
}
async function submitAnggota(kelId) {
  const body = { unsur: $('#mAngUnsur').value.trim(), nama_anggota: $('#mAngNama').value.trim(), peran: $('#mAngPeran').value.trim(), kontak: $('#mAngKontak').value.trim() };
  try { await api('/api/kelompok-layanan/' + kelId + '/anggota', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Anggota ditambahkan.'); show('kelompok', kelId); }
  catch (e) { toast(e.message, 'err'); }
}
function openRapatModal(kelId) {
  openModal('Catat Rapat Berkala',
    `<form id="rapForm" onsubmit="event.preventDefault(); submitRapat(${kelId})">
      <label>Tanggal rapat <span class="req">*</span></label><input id="mRapTgl" type="date" value="${todayISO(0)}" required>
      <label>Agenda</label><textarea id="mRapAgenda" rows="2" placeholder="cth: Koordinasi pengawasan klien integrasi wilayah ${esc(instKecContoh())}"></textarea>
      <label>Hasil rapat</label><textarea id="mRapHasil" rows="2" placeholder="cth: Disepakati patroli gabungan tiap bulan"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('rapForm').requestSubmit()">Simpan Rapat</button>`);
}
async function submitRapat(kelId) {
  const body = { tanggal: $('#mRapTgl').value, agenda: $('#mRapAgenda').value.trim(), hasil: $('#mRapHasil').value.trim() };
  try { await api('/api/kelompok-layanan/' + kelId + '/rapat', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Rapat tercatat.'); show('kelompok', kelId); }
  catch (e) { toast(e.message, 'err'); }
}
function openInfoKlienModal(kelId) {
  openModal('Catat Info Keberadaan Klien',
    `<form id="infoForm" onsubmit="event.preventDefault(); submitInfoKlien(${kelId})">
      ${klienPickerHTML('infoKlien', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <label>Tingkat info <span class="req">*</span></label><select id="mInfoTingkat"><option>KELURAHAN</option><option>KECAMATAN</option><option>KOTA</option></select>
      <label>Tanggal laporan</label><input id="mInfoTgl" type="date" value="${todayISO(0)}">
      <label>Keterangan</label><textarea id="mInfoKet" rows="2" placeholder="cth: Klien terlihat bekerja di bengkel RT 03, kondisi baik"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('infoForm').requestSubmit()">Simpan Info</button>`);
}
async function submitInfoKlien(kelId) {
  const kid = pickedKlien('infoKlien');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), tingkat_info: $('#mInfoTingkat').value, tgl_lapor: $('#mInfoTgl').value || null, keterangan: $('#mInfoKet').value.trim() };
  try { await api('/api/kelompok-layanan/' + kelId + '/info-klien', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Info keberadaan klien tercatat.'); show('kelompok', kelId); }
  catch (e) { toast(e.message, 'err'); }
}

/* ---------- Pemanggilan 1/2/3 (di menu Pelanggaran) ---------- */
let PM_ROWS = [];
async function loadPemanggilanList() {
  const el = $('#pemanggilanList'); if (!el) return;
  const kid = pickedKlien('pmKlien');
  if (!kid) { el.innerHTML = '<p class="muted small">Pilih klien dulu (Cari → pilih dari daftar).</p>'; return; }
  el.innerHTML = skeletonSection('daftar'); // v2.05
  try {
    const rows = await api('/api/pemanggilan?klien_id=' + kid);
    PM_ROWS = Array.isArray(rows) ? rows : [];
    if (!PM_ROWS.length) { el.innerHTML = emptyState('✉️', 'Belum ada pemanggilan', 'Tambah Surat Pemanggilan Pertama bila klien tidak wajib lapor.'); return; }
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Pemanggilan</th><th>Tgl Kirim</th><th>Cara Kirim</th><th>Status</th><th>Keterangan</th><th></th></tr></thead><tbody>
    ${PM_ROWS.map(p => `<tr><td><b>Pemanggilan ke-${p.nomor}</b>${p.usulan_id ? `<br><span class="muted small">Usulan #${p.usulan_id}</span>` : ''}</td>
      <td>${fmtTgl(p.tgl_kirim)}</td><td>${esc(p.cara_kirim)}</td>
      <td><span class="badge ${p.status === 'Diabaikan' || p.status === 'Tidak Hadir' ? 'danger' : p.status === 'Diterima' ? '' : 'info'}">${esc(p.status)}</span></td>
      <td class="small">${esc(p.keterangan || '—')}</td>
      <td><div class="btn-row">${p.status === 'Terkirim' ? `<button class="primary sm" onclick="setPemanggilanStatus(${p.id}, 'Diterima')">Diterima</button><button class="danger sm" onclick="setPemanggilanStatus(${p.id}, 'Diabaikan')">Diabaikan</button>` : ''}<button class="ghost sm" onclick="cetakPemanggilan(${p.id})">🖨 Cetak Surat</button></div></td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint">Pemanggilan ke-1 → ke-2 → ke-3 (selama 30 hari). Bila ke-3 diabaikan: kunjungan rumah + surat keterangan pemerintah setempat → Sidang TPP → rekomendasi pencabutan sementara.</p>`;
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat pemanggilan: ${esc(e.message)}</div>`; }
}
function openPemanggilanModal() {
  openModal('Tambah Surat Pemanggilan',
    `<form id="pmForm" onsubmit="event.preventDefault(); submitPemanggilan()">
      ${klienPickerHTML('pmAdd', 'Klien <span class="req">*</span>', 'terdaftar_pembimbingan')}
      <p><button type="button" class="ghost sm" onclick="loadPelanggaranForKlien2('pmAdd')">Muat pelanggaran klien ini ↓</button></p>
      <label>Pelanggaran terkait (opsional)</label><select id="pmPel"><option value="">— Tanpa pelanggaran spesifik —</option></select>
      <div class="form-grid">
        <div><label>Tanggal kirim <span class="req">*</span></label><input id="mPmTgl" type="date" value="${todayISO(0)}" required></div>
        <div><label>Cara kirim</label><select id="mPmCara"><option>Surat</option><option>Langsung</option><option>Daring</option></select></div>
      </div>
      <label>Keterangan</label><textarea id="mPmKet" rows="2" placeholder="cth: Klien tidak wajib lapor bulan Desember tanpa alasan sah"></textarea>
      <p class="hint">Nomor pemanggilan (1/2/3) dihitung otomatis. Maksimal 3.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('pmForm').requestSubmit()">Tambah Pemanggilan</button>`);
}
async function loadPelanggaranForKlien2(prefix) {
  const kid = pickedKlien(prefix), sel = $('#pmPel');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  try {
    const k = await api('/api/klien/' + kid);
    const rows = k.pelanggaran || [];
    sel.innerHTML = '<option value="">— Tanpa pelanggaran spesifik —</option>' + rows.map(p => `<option value="${p.id}">${esc(p.jenis)} — ${fmtTgl(p.tanggal)}</option>`).join('');
    if (!rows.length) toast('Klien ini belum punya catatan pelanggaran.');
  } catch (e) { toast(e.message, 'err'); }
}
async function submitPemanggilan() {
  const kid = pickedKlien('pmAdd');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), pelanggaran_id: $('#pmPel').value ? Number($('#pmPel').value) : null, tgl_kirim: $('#mPmTgl').value, cara_kirim: $('#mPmCara').value, keterangan: $('#mPmKet').value.trim() };
  try { const d = await api('/api/pemanggilan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Surat Pemanggilan ke-' + d.nomor + ' dibuat.'); loadPemanggilanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function setPemanggilanStatus(id, status) {
  try { await api('/api/pemanggilan/' + id, { method: 'PUT', body: JSON.stringify({ status }) }); toast('Pemanggilan menjadi ' + status + '.'); loadPemanggilanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function cetakPemanggilan(id) {
  try {
    const rows = await api('/api/pemanggilan?klien_id=' + (PM_ROWS.find(p => p.id === id) || {}).klien_id);
    const p = (Array.isArray(rows) ? rows : []).find(x => x.id === id) || PM_ROWS.find(x => x.id === id);
    if (!p) { toast('Pemanggilan tidak ditemukan.', 'err'); return; }
    const k = await api('/api/klien/' + p.klien_id);
    const romawi = ['', 'PERTAMA', 'KEDUA', 'KETIGA'][p.nomor] || p.nomor;
    cetakV16('SURAT PEMANGGILAN ' + romawi, 'Lampiran PAS-05/2026 butir ' + (8 + p.nomor) + ' • ' + INST.nama,
      kopKlienHTML(k) + `<p>Dengan ini kami memanggil Saudara untuk menghadap Pembimbing Kemasyarakatan di ${esc(INST.nama)}, sehubungan dengan ${esc(p.keterangan || 'pelanggaran syarat pembimbingan')}.</p>
      <table class="print-table"><tbody>
      <tr><td>Pemanggilan ke-</td><td><b>${p.nomor} (${romawi})</b></td></tr>
      <tr><td>Tanggal kirim</td><td>${fmtTgl(p.tgl_kirim)}</td></tr>
      <tr><td>Cara kirim</td><td>${esc(p.cara_kirim)}</td></tr>
      <tr><td>Status</td><td>${esc(p.status)}</td></tr></tbody></table>
      <p>Apabila Saudara tidak hadir tanpa alasan yang sah, maka akan diterbitkan ${p.nomor < 3 ? 'Surat Pemanggilan ' + ['', 'Kedua', 'Ketiga'][p.nomor] : 'kunjungan rumah dan tindakan administratif sesuai ketentuan'}.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Usulan Pencabutan bertingkat (aksi di menu Pelanggaran) ---------- */
function openVerifikasiModal(usulanId) {
  openModal('Verifikasi Alasan Ketidakpatuhan',
    `<form id="verForm" onsubmit="event.preventDefault(); submitVerifikasi(${usulanId})">
      <p class="hint">PK <b>wajib memastikan alasan ketidakpatuhan</b> sebelum usulan pencabutan diproses (PAS-05 Bab III.C.1). Verifikasi membuka tenggat <b>7 hari kerja</b> menuju Sidang TPP Bapas (muncul di Agenda).</p>
      <label>Alasan ketidakpatuhan yang sudah dipastikan <span class="req">*</span></label>
      <textarea id="mVerCatatan" rows="3" placeholder="cth: PK memastikan klien tidak lapor 3x tanpa alasan sah; sudah dikunjungi, penjamin dikonfirmasi" required></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('verForm').requestSubmit()">Simpan Verifikasi</button>`);
}
async function submitVerifikasi(usulanId) {
  const catatan = $('#mVerCatatan').value.trim();
  if (!catatan) { toast('Catatan verifikasi wajib diisi.', 'err'); return; }
  try { const d = await api('/api/usulan-pencabutan/' + usulanId + '/verifikasi', { method: 'POST', body: JSON.stringify({ catatan }) }); closeModal(); toast('Alasan terverifikasi — tenggat Sidang TPP Bapas ' + fmtTgl(d.deadline_tpp_bapas) + '.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function openDokumenChecklistModal(usulanId) {
  let d;
  try { d = await api('/api/usulan-pencabutan/' + usulanId + '/dokumen-checklist'); } catch (e) { toast(e.message, 'err'); return; }
  openModal('Checklist Dokumen Usulan Pencabutan',
    `<p class="muted small">Alasan: <b>${esc(d.alasan)}</b>${d.pelanggaran_jenis ? ' • Pelanggaran: ' + esc(d.pelanggaran_jenis) : ''}<br>Paket dokumen berbeda per alasan (PAS-05 Bab III.C.2.b). Centang dokumen yang sudah tersedia.</p>
    <div id="dokCheckList">${d.checklist.map((x, i) => `<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-dok="${esc(x.dokumen)}" ${x.ada ? 'checked' : ''}> ${esc(x.dokumen)}</label>`).join('')}</div>
    <p><button class="ghost sm" onclick="cetakBAP(${usulanId})">🖨 Cetak BAP (18 pertanyaan)</button> <button class="ghost sm" onclick="cetakLaporanRingkasEvaluasi(${usulanId})">🖨 Cetak Laporan Ringkas Evaluasi</button> <button class="ghost sm" onclick="cetakSuratPenghentian(${usulanId})">🖨 Cetak Surat Penghentian</button> <button class="ghost sm" onclick="cetakHomeVisitUsulan(${usulanId}, true)">🖨 Cetak Kunjungan Rumah — diketahui</button> <button class="ghost sm" onclick="cetakHomeVisitUsulan(${usulanId}, false)">🖨 Cetak Kunjungan Rumah — tidak diketahui</button> <button class="ghost sm" onclick="cetakCatatanBimbinganUsulan(${usulanId})">🖨 Catatan Hasil Bimbingan</button></p>`,
    `<button class="ghost" onclick="closeModal()">Tutup</button><button class="primary" onclick="simpanDokumenChecklist(${usulanId})">Simpan Checklist</button>`);
}
async function simpanDokumenChecklist(usulanId) {
  const boxes = document.querySelectorAll('#dokCheckList input[type=checkbox]');
  const checklist = [...boxes].map(b => ({ dokumen: b.dataset.dok, ada: b.checked ? 1 : 0 }));
  try { const d = await api('/api/usulan-pencabutan/' + usulanId + '/dokumen', { method: 'PUT', body: JSON.stringify({ checklist }) }); toast(d.lengkap ? 'Checklist dokumen LENGKAP (' + d.terpenuhi + '/' + d.total + ').' : 'Checklist tersimpan (' + d.terpenuhi + '/' + d.total + ' dokumen).'); closeModal(); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function naikJenjang(usulanId, jenjang) {
  const label = { DIPUTUSKAN: 'Diputuskan' }[jenjang] || jenjang;
  confirmModal('Diputuskan di Bapas — ' + label, 'Putuskan usulan pencabutan ini di tingkat Bapas? Alasan harus sudah terverifikasi.', 'Putuskan', async () => {
    try { await api('/api/usulan-pencabutan/' + usulanId + '/jenjang', { method: 'PUT', body: JSON.stringify({ jenjang }) }); toast('Usulan naik ke jenjang ' + label + '.'); loadUsulanList(); }
    catch (e) { toast(e.message, 'err'); }
  });
}
function tetapkanPenghentian(usulanId) {
  confirmModal('Penghentian Bimbingan — Tetap Diawasi', 'Kepala Bapas menghentikan pembimbingan klien, namun pengawasan TETAP berjalan (Permenkumham 7/2022 Pasal 141 ayat 6) sambil menunggu SK Pencabutan Integrasi.', 'Tetapkan Penghentian', async () => {
    try { await api('/api/usulan-pencabutan/' + usulanId + '/penghentian', { method: 'POST', body: JSON.stringify({}) }); toast('Penghentian bimbingan ditetapkan — klien tetap diawasi.'); loadUsulanList(); }
    catch (e) { toast(e.message, 'err'); }
  });
}
function tetapkanDPO(usulanId) {
  openModal('Tetapkan DPO & Pengembalian Paksa',
    `<form id="dpoForm" onsubmit="event.preventDefault(); submitDPO(${usulanId})">
      <p class="hint">Keberadaan tidak diketahui: usulkan DPO lewat Kepolisian. Diketahui: koordinasi pengembalian paksa ke Lapas/Rutan.</p>
      <label>Catatan pengembalian paksa / koordinasi</label><textarea id="mDpoCatatan" rows="2" placeholder="cth: Koordinasi Polsek ${esc(instKecContoh())} untuk pengembalian paksa ke Rutan ${esc(INST.kota)}"></textarea>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="danger solid" onclick="document.getElementById('dpoForm').requestSubmit()">Tetapkan DPO</button>`);
}
async function submitDPO(usulanId) {
  try { await api('/api/usulan-pencabutan/' + usulanId + '/dpo', { method: 'POST', body: JSON.stringify({ pengembalian_paksa: $('#mDpoCatatan').value.trim() }) }); closeModal(); toast('Klien ditetapkan DPO.'); loadUsulanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function cetakUsulanPencabutan(usulanId) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    const k = await api('/api/klien/' + u.klien_id);
    const dok = Array.isArray(u.dokumen_checklist) ? u.dokumen_checklist : [];
    cetakV16('SURAT USULAN PENCABUTAN', 'Lampiran PAS-05/2026 butir ' + (u.alasan && u.alasan.includes('tidak wajib lapor') ? '17' : '18–21') + ' • ' + INST.nama,
      kopKlienHTML(k) + `<table class="print-table"><tbody>
      <tr><td>Alasan usulan</td><td><b>${esc(u.alasan)}</b></td></tr>
      <tr><td>Pelanggaran terkait</td><td>${esc(u.pelanggaran_jenis || '-')} ${u.pelanggaran_tanggal ? '(' + fmtTgl(u.pelanggaran_tanggal) + ')' : ''}</td></tr>
      <tr><td>Tanggal usulan</td><td>${fmtTgl(u.tgl_usulan)}</td></tr>
      <tr><td>Jenjang</td><td>${esc(u.jenjang || 'TPP_BAPAS')}</td></tr>
      <tr><td>Alasan terverifikasi</td><td>${u.alasan_terverifikasi ? 'Ya — ' + esc(u.alasan_terverifikasi_catatan || '') : 'Belum'}</td></tr>
      <tr><td>Status</td><td>${esc(u.status)}${u.diputuskan_oleh ? ' oleh ' + esc(u.diputuskan_oleh) : ''}</td></tr></tbody></table>
      <h3>Lampiran dokumen (${dok.filter(x => x.ada).length}/${dok.length})</h3><ol>${dok.map(x => `<li>${esc(x.dokumen)} ${x.ada ? '✓' : '(belum ada)'}</li>`).join('')}</ol>
      <p>Usulan ini ditujukan kepada Direktur Jenderal Pemasyarakatan c.q. Direktur Bimbingan Kemasyarakatan, dengan tembusan Kepala Kantor Wilayah.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakLaporanRingkasEvaluasi(usulanId) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    const k = await api('/api/klien/' + u.klien_id);
    cetakV16('LAPORAN RINGKAS EVALUASI BIMBINGAN', 'Lampiran PAS-05/2026 • ' + INST.nama,
      kopKlienHTML(k) + `<h3>Pendahuluan</h3><p>Evaluasi pembimbingan klien sehubungan dengan usulan pencabutan: ${esc(u.alasan)} (usulan ${fmtTgl(u.tgl_usulan)}).</p>
      <h3>Proses Bimbingan</h3><p>Konseling individual, frekuensi pertemuan, dan program yang telah diikuti klien selama masa pembimbingan.</p>
      <h3>Perkembangan</h3><p>Perkembangan negatif yang mendasari usulan pencabutan: ${esc(u.alasan)}.</p>
      <h3>Kesimpulan</h3><p>....................................................................................................................................</p>
      <h3>Saran</h3><p>....................................................................................................................................</p>
      <p class="muted small">Tembusan: Kepala Kantor Wilayah • Arsip.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakSuratPenghentian(usulanId) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    const k = await api('/api/klien/' + u.klien_id);
    cetakV16('SURAT PENGHENTIAN PEMBIMBINGAN', 'Lampiran PAS-05/2026 • merujuk Permenkumham 7/2022 Pasal 139 & Pasal 141 ayat (6)',
      kopKlienHTML(k) + `<p>Sehubungan dengan ${esc(u.alasan)}, dengan ini pembimbingan terhadap klien tersebut di atas <b>DIHENTIKAN</b>. Terhadap klien yang dikenakan penghentian pembimbingan, Kepala Bapas <b>tetap melakukan pengawasan</b> (Pasal 141 ayat 6).</p>
      <p>Surat penghentian ini dapat menjadi dasar sementara penahanan sambil menunggu Surat Keputusan Pencabutan Integrasi. Setelah SK pencabutan diterbitkan, klien dikembalikan ke Lapas/Rutan terdekat dengan berkoordinasi dengan Kepolisian dan Kanwil.</p>
      <p class="muted small">Tembusan: Kepala Kantor Wilayah • Kepolisian setempat.</p>`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- Tim Pengawasan Kerja Sosial + After Care (menu Pembimbingan) ---------- */
let TIM_ROWS = [];
async function loadTimPengawasanList() {
  const el = $('#timList'); if (!el) return;
  try {
    const rows = await api('/api/tim-pengawasan');
    TIM_ROWS = Array.isArray(rows) ? rows : [];
    if (!TIM_ROWS.length) { el.innerHTML = '<p class="muted small">Belum ada Tim Pengawasan. Tim dibentuk Kepala Bapas bila klien kerja sosial diduga melanggar syarat.</p>'; return; }
    el.innerHTML = TIM_ROWS.map(t => `<div class="list-row"><div class="grow"><b>Tim Pengawasan — ${esc(t.klien_nama)}</b> <span class="badge ${t.status === 'SELESAI' ? 'slate' : 'warn'}">${esc(t.status)}</span>
      <div class="meta">Surat perintah: ${esc(t.no_surat_perintah || '-')} • Dibentuk ${fmtTgl(t.tgl_pembentukan)} • Tenggat investigasi ${fmtTgl(t.deadline_investigasi)} • Kerja sosial ${t.jam_selesai}/${t.total_jam} jam</div>
      ${t.rekomendasi_jaksa ? `<div class="meta">Rekomendasi ke Jaksa: <b>${esc(t.rekomendasi_jaksa)}</b>${t.rincian_rekomendasi ? ' — ' + esc(t.rincian_rekomendasi) : ''}</div>` : ''}</div>
      <div class="btn-row"><button class="primary sm" onclick="openTimDetailModal(${t.id})">Kelola →</button></div></div>`).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat tim: ${esc(e.message)}</div>`; }
}
function openTimPengawasanModal() {
  openModal('Bentuk Tim Pengawasan — Pidana Kerja Sosial',
    `<form id="timForm" onsubmit="event.preventDefault(); submitTimPengawasan()">
      ${klienPickerHTML('timKlien', 'Klien (program Kerja Sosial) <span class="req">*</span>')}
      <label>ID Kerja Sosial <span class="req">*</span></label><input id="mTimKs" type="number" placeholder="Lihat ID di Profil Klien 360 klien (bagian Pidana Kerja Sosial)" required>
      <label>No. Surat Perintah Kepala Bapas</label><input id="mTimSp" placeholder="cth: SP-001/XII/2026">
      <label>Anggota tim</label><input id="mTimAnggota" placeholder="cth: PK A, PK B, Kasubsi Bimkemas">
      <label>Tanggal pembentukan</label><input id="mTimTgl" type="date" value="${todayISO(0)}">
      <p class="hint">Tim melakukan investigasi &amp; verifikasi <b>maksimal 7 hari</b> (tenggat dihitung otomatis), lalu hasilnya dibawa ke Sidang TPP Bapas.</p>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('timForm').requestSubmit()">Bentuk Tim</button>`);
}
async function submitTimPengawasan() {
  const kid = pickedKlien('timKlien');
  if (!kid) { toast('Pilih klien dulu (Cari → pilih dari daftar).', 'err'); return; }
  const body = { klien_id: Number(kid), kerja_sosial_id: Number($('#mTimKs').value), no_surat_perintah: $('#mTimSp').value.trim(), anggota: $('#mTimAnggota').value.trim(), tgl_pembentukan: $('#mTimTgl').value || null };
  try { const d = await api('/api/tim-pengawasan', { method: 'POST', body: JSON.stringify(body) }); closeModal(); toast('Tim Pengawasan dibentuk — tenggat investigasi ' + fmtTgl(d.deadline_investigasi) + '.'); loadTimPengawasanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function openTimDetailModal(id) {
  const t = TIM_ROWS.find(x => x.id === id);
  if (!t) { toast('Tim tidak ditemukan.', 'err'); return; }
  const URUTAN = ['DIBENTUK', 'INVESTIGASI', 'TPP', 'REKOMENDASI_JAKSA', 'SELESAI'];
  const next = URUTAN[URUTAN.indexOf(t.status) + 1];
  openModal('Tim Pengawasan — ' + t.klien_nama,
    `<p class="muted small">Surat perintah: ${esc(t.no_surat_perintah || '-')} • Anggota: ${esc(t.anggota || '-')} • Tenggat investigasi: <b>${fmtTgl(t.deadline_investigasi)}</b> • Status: <b>${esc(t.status)}</b></p>
    <label>Hasil investigasi &amp; verifikasi</label><textarea id="mTimHasil" rows="3" placeholder="Dokumen yang diperiksa, wawancara klien & pihak terkait, temuan…">${esc(t.hasil_investigasi || '')}</textarea>
    <label>ID Sidang TPP Bapas (wajib sebelum rekomendasi ke Jaksa)</label><input id="mTimSidang" type="number" value="${t.sidang_tpp_id || ''}" placeholder="cth: 2">
    <p><button class="ghost sm" onclick="simpanTimHasil(${t.id})">Simpan Hasil Investigasi</button></p>
    ${next ? `<div class="divider"></div><p><button class="primary sm" onclick="majuTimStatus(${t.id}, '${next}')">Lanjut: ${next === 'INVESTIGASI' ? 'Mulai Investigasi' : next === 'TPP' ? 'Ke Sidang TPP Bapas' : next === 'REKOMENDASI_JAKSA' ? 'Rekomendasi ke Jaksa' : 'Selesai'}</button></p>` : '<p class="muted small">Tim sudah selesai.</p>'}
    ${t.status === 'TPP' || t.status === 'REKOMENDASI_JAKSA' ? `<div class="divider"></div><h3>Rekomendasi ke Jaksa</h3>
      <label>Rekomendasi</label><select id="mTimRek"><option value="ULANGI_KERJA_SOSIAL">Mengulangi seluruh/sebagian kerja sosial</option><option value="PENJARA_PENGGANTI">Menjalani seluruh/sebagian pidana penjara pengganti</option><option value="DENDA_PENGGANTI">Membayar seluruh/sebagian denda pengganti / penjara pengganti denda</option><option value="TIDAK_TERBUKTI">Tidak terbukti melanggar</option></select>
      <label>Rincian rekomendasi</label><textarea id="mTimRincian" rows="2"></textarea>
      <p><button class="primary sm" onclick="submitTimRekomendasi(${t.id})">Kirim Rekomendasi ke Jaksa</button></p>` : ''}`,
    `<button class="ghost" onclick="closeModal()">Tutup</button>`);
}
async function simpanTimHasil(id) {
  const body = { hasil_investigasi: $('#mTimHasil').value.trim() };
  const sid = $('#mTimSidang').value; if (sid) body.sidang_tpp_id = Number(sid);
  try { await api('/api/tim-pengawasan/' + id, { method: 'PUT', body: JSON.stringify(body) }); toast('Hasil investigasi tersimpan.'); closeModal(); loadTimPengawasanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function majuTimStatus(id, status) {
  const body = { status };
  const hasil = $('#mTimHasil'); if (hasil && hasil.value.trim()) body.hasil_investigasi = hasil.value.trim();
  const sid = $('#mTimSidang'); if (sid && sid.value) body.sidang_tpp_id = Number(sid.value);
  try { await api('/api/tim-pengawasan/' + id, { method: 'PUT', body: JSON.stringify(body) }); toast('Tim maju ke status ' + status + '.'); closeModal(); loadTimPengawasanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function submitTimRekomendasi(id) {
  const body = { rekomendasi_jaksa: $('#mTimRek').value, rincian_rekomendasi: $('#mTimRincian').value.trim() };
  try { await api('/api/tim-pengawasan/' + id + '/rekomendasi', { method: 'POST', body: JSON.stringify(body) }); toast('Rekomendasi ke Jaksa tercatat.'); closeModal(); loadTimPengawasanList(); }
  catch (e) { toast(e.message, 'err'); }
}
async function loadAfterCareList() {
  const el = $('#afterCareList'); if (!el) return;
  try {
    const rows = await api('/api/after-care');
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) { el.innerHTML = '<p class="muted small">Belum ada After Care. After Care di-assign lewat wizard Registrasi — maks 6 bulan, dikuatkan SK Kepala Bapas.</p>'; return; }
    el.innerHTML = list.map(a => `<div class="list-row"><div class="grow"><b>${esc(a.klien_nama)}</b> <span class="badge ${a.status === 'Selesai' ? 'slate' : ''}">${esc(a.status)}</span><div class="meta">${fmtTgl(a.tgl_mulai)} – ${fmtTgl(a.tgl_akhir)} • SK Kepala Bapas: ${esc(a.no_sk_kepala)} • PK: ${esc(a.pk_nama || '-')}</div>${a.catatan_khusus ? `<div class="meta">Catatan khusus: ${esc(a.catatan_khusus)}</div>` : ''}</div></div>`).join('');
  } catch (e) { el.innerHTML = `<div class="alert">Gagal memuat After Care: ${esc(e.message)}</div>`; }
}
/* ---------- Orientasi + Kartu Pembimbingan (Profil Klien 360) ---------- */
async function loadOrientasiSection(kid) {
  if (!$('#orientasiSection')) return;
  try {
    const rows = await api('/api/klien/' + kid + '/orientasi');
    const el = $('#orientasiSection'); // v2.06 elemen terkini, bukan simpul lepas
    if (!el || !CUR_KLIEN || String(CUR_KLIEN.id) !== String(kid)) return;
    const list = Array.isArray(rows) ? rows : [];
    const o = list[0];
    el.innerHTML = `<div class="divider"></div>
    <div class="card-head"><h3>Orientasi &amp; Kartu Pembimbingan</h3>${CUR_KLIEN && String(CUR_KLIEN.id) === String(kid) && klienSedangDibimbingUI(CUR_KLIEN) ? `<span class="btn-row"><button class="ghost sm noprint" onclick="cetakDokumenOrientasi(${kid})">🖨 Cetak Dokumen Orientasi</button><button class="ghost sm noprint" onclick="cetakKartuPembimbingan(${kid})">🪪 Cetak Kartu Pembimbingan</button>${o ? '' : `<button class="primary sm noprint" onclick="openOrientasiModal(${kid})">+ Catat Orientasi</button>`}</span>` : ''}</div>
    ${!o && CUR_KLIEN && String(CUR_KLIEN.id) === String(kid) && !klienSedangDibimbingUI(CUR_KLIEN) ? `<p class="hint">Orientasi dicatat sesudah klien Aktif Bimbingan.</p>` : ''}
    ${o ? `<dl class="kv">
      <dt>Tanggal orientasi</dt><dd>${fmtTgl(o.tgl_orientasi)}</dd>
      <dt>Materi dijelaskan</dt><dd>${[['Hak', o.hak_dijelaskan], ['Kewajiban', o.kewajiban_dijelaskan], ['Larangan', o.larangan_dijelaskan], ['Sanksi', o.sanksi_dijelaskan]].map(([l, v]) => (v ? '✓ ' : '— ') + l).join(' • ')}</dd>
      <dt>Pernyataan kesanggupan</dt><dd>${o.pernyataan_kesanggupan ? 'Ditandatangani' : 'Belum'}</dd>
      ${(o.saksi_penjamin || o.saksi_pk) ? `<dt>Saksi penjamin / PK</dt><dd>${esc(o.saksi_penjamin || '-')} / ${esc(o.saksi_pk || '-')}</dd>` : ''}
      <dt>Dikukuhkan Kepala Bapas</dt><dd>${o.dikukuhkan_kepala ? 'Ya' : 'Belum'}</dd>
      ${o.no_kartu_pembimbingan ? `<dt>No. Kartu Pembimbingan</dt><dd><b>${esc(o.no_kartu_pembimbingan)}</b></dd>` : ''}</dl>
      ${CUR_KLIEN && String(CUR_KLIEN.id) === String(kid) && klienSedangDibimbingUI(CUR_KLIEN) ? `<p class="noprint"><button class="ghost sm" onclick="openOrientasiModal(${kid}, ${o.id})">Ubah Orientasi</button></p>` : ''}`
    : `<p class="muted small">Belum ada orientasi tercatat.</p>`}`;
  } catch (e) {
    const el = $('#orientasiSection');
    if (el && CUR_KLIEN && String(CUR_KLIEN.id) === String(kid)) el.innerHTML = '';
  }
}
async function loadTahapSection(kid) {
  if (!$('#tahapSection')) return;
  try {
    const d = await api('/api/klien/' + kid + '/tahap');
    const el = $('#tahapSection'); // v2.06 elemen terkini, bukan simpul lepas
    if (!el || !CUR_KLIEN || String(CUR_KLIEN.id) !== String(kid)) return;
    if (!d || !d.tahap) { el.innerHTML = ''; return; }
    const labelTahap = { AWAL: 'Tahap Awal (0–1/4)', LANJUTAN: 'Tahap Lanjutan (1/4–3/4)', AKHIR: 'Tahap Akhir (3/4–selesai)' };
    el.innerHTML = `<div class="divider"></div>
    <div class="card-head"><h3>Tahap Bimbingan</h3><button class="ghost sm noprint" onclick="show('tahap')">Buka Tahap &amp; Re-assessment →</button></div>
    <dl class="kv">
      <dt>Tahap saat ini</dt><dd><b>${esc(labelTahap[d.tahap] || d.tahap)}</b> — periode ${fmtTgl(d.tgl_mulai)} s.d. ${fmtTgl(d.tgl_akhir)}</dd>
      <dt>Batas 1/4 / 3/4</dt><dd>${fmtTgl(d.batas_seperempat)} / ${fmtTgl(d.batas_tigaperempat)}</dd>
      <dt>Tahap berikutnya</dt><dd>${d.tahap_berikutnya ? esc(labelTahap[d.tahap_berikutnya] || d.tahap_berikutnya) + (d.batas_tahap_berikutnya ? ' (batas ' + fmtTgl(d.batas_tahap_berikutnya) + ')' : '') : '— (sudah tahap akhir)'}</dd>
      <dt>Risiko (daftar Sidang TPP terakhir)</dt><dd>${esc(d.asesmen_risiko || 'Belum dinilai')}</dd>
      <dt>Klasifikasi re-assessment terakhir</dt><dd>${(d.klasifikasi_terakhir || [])[0] ? esc((d.klasifikasi_terakhir[0]).tahap) + ': ' + esc((d.klasifikasi_terakhir[0]).tingkat) + ' (' + fmtTgl((d.klasifikasi_terakhir[0]).tgl_klasifikasi) + ')' : 'Belum ada'}</dd>
    </dl>
    ${d.perlu_transisi ? '<p><span class="badge danger">Batas tahap sudah lewat — wajib re-assessment + Sidang TPP tahap</span></p>' : ''}`;
  } catch (e) {
    const el = $('#tahapSection');
    if (el && CUR_KLIEN && String(CUR_KLIEN.id) === String(kid)) el.innerHTML = '';
  }
}
function openOrientasiModal(kid, orientasiId) {
  openModal(orientasiId ? 'Ubah Orientasi' : 'Catat Orientasi Klien',
    `<form id="orForm" onsubmit="event.preventDefault(); submitOrientasi(${kid}${orientasiId ? ', ' + orientasiId : ''})">
      <p class="hint">Materi orientasi (Standar Bimbingan 2016): <b>Hak</b> (pembimbingan, konseling, keterampilan, perawatan, hidup layak, pekerjaan, informasi, izin keluar negeri, kartu pembimbingan, beribadah) • <b>Kewajiban</b> (melapor, melaksanakan bimbingan, menaati peraturan/program, lapor perubahan alamat, lapor ancaman, komunikasi selama masa bimbingan &amp; percobaan) • <b>Larangan</b> (tidak melanggar hukum lagi, tidak meresahkan, tidak malas bekerja, tidak mengabaikan program, tidak pindah tanpa melapor) • <b>Sanksi</b> (3x ketidakpatuhan → pencabutan).</p>
      <label>Tanggal orientasi</label><input id="mOrTgl" type="date" value="${todayISO(0)}">
      <div class="form-grid">
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrHak" checked> Hak dijelaskan (10 hak)</label></div>
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrKewajiban" checked> Kewajiban dijelaskan (6)</label></div>
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrLarangan" checked> Larangan dijelaskan (5)</label></div>
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrSanksi" checked> Sanksi dijelaskan</label></div>
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrPernyataan" checked> Pernyataan kesanggupan ditandatangani</label></div>
        <div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mOrKukuh"> Dikukuhkan Kepala Bapas</label></div>
      </div>
      <div class="form-grid">
        <div><label>Saksi penjamin</label><input id="mOrSaksiPenjamin" placeholder="Nama penjamin"></div>
        <div><label>Saksi PK</label><input id="mOrSaksiPk" placeholder="Nama PK"></div>
      </div>
    </form>`,
    `<button class="ghost" onclick="closeModal()">Batal</button><button class="primary" onclick="document.getElementById('orForm').requestSubmit()">Simpan Orientasi</button>`);
}
async function submitOrientasi(kid, orientasiId) {
  const body = {
    tgl_orientasi: $('#mOrTgl').value || null,
    hak_dijelaskan: $('#mOrHak').checked ? 1 : 0, kewajiban_dijelaskan: $('#mOrKewajiban').checked ? 1 : 0,
    larangan_dijelaskan: $('#mOrLarangan').checked ? 1 : 0, sanksi_dijelaskan: $('#mOrSanksi').checked ? 1 : 0,
    pernyataan_kesanggupan: $('#mOrPernyataan').checked ? 1 : 0, dikukuhkan_kepala: $('#mOrKukuh').checked ? 1 : 0,
    saksi_penjamin: $('#mOrSaksiPenjamin').value.trim(), saksi_pk: $('#mOrSaksiPk').value.trim(),
  };
  try {
    if (orientasiId) await api('/api/orientasi/' + orientasiId, { method: 'PUT', body: JSON.stringify(body) });
    else { const d = await api('/api/klien/' + kid + '/orientasi', { method: 'POST', body: JSON.stringify(body) }); toast('Orientasi tercatat — kartu pembimbingan ' + d.no_kartu_pembimbingan + '.'); }
    closeModal(); if (CUR_VIEW !== 'profil') return; await profil(kid);
  } catch (e) { toast(e.message, 'err'); }
}
// v1.92 — dokumen cetak Orientasi & Kartu Pembimbingan dari server
// (berkop Bapas, hanya klien Aktif Bimbingan — server menolak
// Litmas saja/Berakhir dan PK bukan penanggung jawab), dibuka
// lewat preview modal v1.84: cetak/unduh hanya dokumennya.
function cetakDokumenOrientasi(kid) {
  bukaPreviewFile('/api/klien/' + kid + '/dokumen-pembimbingan?jenis=orientasi',
    'Dokumen Orientasi Pembimbingan', 'Dokumen Orientasi Pembimbingan.html');
}
function cetakKartuPembimbingan(kid) {
  bukaPreviewFile('/api/klien/' + kid + '/dokumen-pembimbingan?jenis=kartu',
    'Kartu Pembimbingan', 'Kartu Pembimbingan.html');
}
/* ---------- BAP & Laporan Kunjungan Rumah (template cetak PAS-05/2026) ---------- */
const BAP_18_PERTANYAAN = [
  'Identitas klien (nama, tempat/tanggal lahir, alamat, pekerjaan)',
  'Status integrasi klien (PB/CB/CMB/Asimilasi) dan masa bimbingan',
  'Apakah klien memahami syarat umum dan syarat khusus pembimbingan?',
  'Kapan terakhir kali klien wajib lapor? Apakah tepat waktu?',
  'Kegiatan sehari-hari klien (pekerjaan, kegiatan di rumah/lingkungan)',
  'Hubungan klien dengan keluarga dan penjamin',
  'Hubungan klien dengan lingkungan/masyarakat sekitar',
  'Kronologi tindak pidana / pelanggaran yang dilakukan klien',
  'Motif klien melakukan pelanggaran tersebut',
  'Apakah pelanggaran dilakukan sendiri atau bersama orang lain?',
  'Apakah klien sadar saat melakukan pelanggaran, atau di bawah pengaruh zat?',
  'Apakah klien menyadari perbuatannya melanggar hukum?',
  'Apakah klien menyadari perbuatannya melanggar syarat integrasi?',
  'Apakah klien memahami konsekuensi pelanggaran terhadap program integrasinya?',
  'Apa alasan klien tetap melakukan pelanggaran?',
  'Apakah klien menyesali perbuatannya?',
  'Hal lain yang perlu disampaikan klien',
  'Keterangan tambahan pemeriksa',
];
async function cetakBAP(usulanId) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    const k = await api('/api/klien/' + u.klien_id);
    cetakV16('BERITA ACARA PEMERIKSAAN', 'Lampiran PAS-05/2026 butir 1 — Kelengkapan Usulan Pencabutan Klien',
      kopKlienHTML(k) + `<p>Pada hari ini, tim pemeriksa ${esc(INST.nama)} melakukan pemeriksaan terhadap klien tersebut di atas sehubungan dengan usulan pencabutan (${esc(u.alasan)}). Berita acara ini dibacakan ulang kepada klien dan ditandatangani.</p>
      <p class="muted small">Tim pemeriksa (3 orang): 1) ........................ (NIP ............) 2) ........................ (NIP ............) 3) ........................ (NIP ............)</p>
      <h3>18 Pertanyaan Baku</h3><ol>${BAP_18_PERTANYAAN.map(q => `<li>${esc(q)}<br><span class="muted">Jawaban: ....................................................................................................................................</span></li>`).join('')}</ol>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakHomeVisitUsulan(usulanId, diketahui) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    cetakHomeVisit(u.klien_id, diketahui);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakCatatanBimbinganUsulan(usulanId) {
  try {
    const rows = await api('/api/usulan-pencabutan');
    const u = (Array.isArray(rows) ? rows : []).find(x => x.id === usulanId);
    if (!u) { toast('Usulan tidak ditemukan.', 'err'); return; }
    cetakCatatanBimbingan(u.klien_id);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakCatatanBimbingan(klienId) {
  try {
    const k = await api('/api/klien/' + klienId);
    const cb = k.catatan_bimbingan || [];
    cetakV16('CATATAN HASIL BIMBINGAN', 'Lampiran PAS-05/2026 • ' + INST.nama,
      kopKlienHTML(k, { foto: true }) + `<h3>Catatan Bimbingan</h3>` + (cb.length ? `<ol>${cb.map(c => `<li><b>${fmtTgl(c.tanggal)}</b> — ${esc(c.catatan || c.hasil || c.isi || '—')} ${c.pk_nama ? '(PK: ' + esc(c.pk_nama) + ')' : ''}</li>`).join('')}</ol>` : '<p>Belum ada catatan bimbingan.</p>') + `<h3>Catatan tambahan</h3><p>....................................................................................................................................</p>`);
  } catch (e) { toast(e.message, 'err'); }
}
async function cetakHomeVisit(klienId, diketahui) {
  try {
    const k = await api('/api/klien/' + klienId);
    cetakV16('LAPORAN HASIL KUNJUNGAN RUMAH', 'Lampiran PAS-05/2026 butir ' + (diketahui ? '2 — Klien diketahui keberadaannya' : '3 — Klien tidak diketahui keberadaannya'),
      kopKlienHTML(k, { foto: true }) + `<h3>Permasalahan</h3><p>${diketahui ? 'Klien tidak wajib lapor 3x berturut-turut; Surat Pemanggilan 1, 2, dan 3 sudah diterima namun diabaikan.' : 'Klien tidak diketahui keberadaannya; dilampirkan surat pernyataan RT/Lurah/Camat dan warga sekitar.'}</p>
      <h3>Evaluasi</h3><p>${diketahui ? 'Pelanggaran Pasal 139 — diberikan peringatan terakhir; bila tetap melanggar, diusulkan pencabutan dan pengembalian ke Lapas/Rutan terdekat.' : 'Pindah alamat tanpa melapor — diusulkan pencabutan dan penetapan DPO.'}</p>
      <h3>Catatan kunjungan</h3><p>....................................................................................................................................</p>`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- v1.35 — Paket Perapihan UI ----------
   Toolbar pencarian+filter ringkas, dropdown panjang bisa diketik,
   dan saran klien di form. Murni tampilan: nilai yang terkirim ke
   server sama persis seperti sebelumnya (elemen asli tetap menjadi
   sumber nilai; komponen baru hanya membungkusnya). */
function ssNormal(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
function ssSaringOpsi(opsi, q) {
  const kata = ssNormal(q);
  if (!kata) return opsi.slice();
  const cocok = opsi.filter(o => ssNormal(o.label).includes(kata));
  if (cocok.length) return cocok;
  if (typeof window !== 'undefined' && window.Fuse) {
    try { return new window.Fuse(opsi, { keys: ['label'], threshold: 0.4, ignoreLocation: true }).search(q).map(r => r.item); } catch (e) { /* abaikan */ }
  }
  return [];
}
function ssLabelTerpilih(sel) {
  const o = sel.options[sel.selectedIndex];
  return o ? o.textContent.trim() : '';
}
function ssSinkron(sel) {
  const wrap = sel.closest('.ss-wrap'); if (!wrap) return;
  const inp = wrap.querySelector('.ss-input');
  if (inp && document.activeElement !== inp) inp.value = ssLabelTerpilih(sel);
}
function ssTutupSemua(kecuali) {
  document.querySelectorAll('.ss-wrap.terbuka').forEach(w => {
    if (w === kecuali) return;
    w.classList.remove('terbuka');
    const inp = w.querySelector('.ss-input, .dd-saran-input');
    if (inp) inp.setAttribute('aria-expanded', 'false');
    const sel = w.querySelector('select'); if (sel) ssSinkron(sel);
  });
}
// v1.68 — panel daftar tidak ketimpa/terpotong kartu atau modal di HP:
// bila ruang di bawah kontrol sempit dan di atas lega, panel membuka
// ke atas; z-index wadah terbuka diangkat di style.css.
function ddAturArah(wrap) {
  const r = wrap.getBoundingClientRect();
  const ruangBawah = window.innerHeight - r.bottom;
  wrap.classList.toggle('ke-atas', ruangBawah < 300 && r.top > 320);
}
function ssRenderList(wrap, sel, inp) {
  const list = wrap.querySelector('.ss-list');
  const semua = [...sel.options].map(o => ({ value: o.value, label: o.textContent.trim() }));
  const q = inp.value === ssLabelTerpilih(sel) ? '' : inp.value;
  const cocok = ssSaringOpsi(semua, q);
  const hasil = cocok.slice(0, 80);
  wrap._ssHasil = hasil;
  if (wrap._ssAktif == null || wrap._ssAktif >= hasil.length) wrap._ssAktif = hasil.findIndex(o => String(o.value) === String(sel.value));
  list.innerHTML = (hasil.length
    ? hasil.map((o, i) => `<button type="button" class="ss-item dd-item${i === wrap._ssAktif ? ' aktif' : ''}${String(o.value) === String(sel.value) ? ' terpilih' : ''}" data-i="${i}" role="option">${esc(o.label) || '—'}</button>`).join('')
    : '<div class="ss-kosong dd-kosong">Tidak ada pilihan yang cocok.</div>')
    + (cocok.length > hasil.length ? `<div class="ss-kosong dd-kosong">Menampilkan ${hasil.length} dari ${cocok.length} pilihan — ketik untuk menyaring.</div>` : '');
  list.querySelectorAll('.ss-item').forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); ssPilih(wrap, sel, inp, hasil[Number(b.dataset.i)]); }));
}
function ssPilih(wrap, sel, inp, opsi) {
  if (!opsi) return;
  sel.value = opsi.value;
  inp.value = opsi.label;
  wrap._ssBaruPilih = true; // v1.68 fokus balik tidak membuka panel lagi
  wrap.classList.remove('terbuka');
  sel.dispatchEvent(new Event('input', { bubbles: true }));
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  if (document.body.contains(inp)) inp.focus();
}
function jadikanSearchableSelect(sel) {
  if (!sel || sel.dataset.ss || sel.multiple || sel.options.length < 8) return false;
  if (sel.classList.contains('picker-sel')) return false; // hanya picker klien; tpkSel/ajkSel/pbLSel ikut searchable
  sel.dataset.ss = '1';
  const wrap = document.createElement('div');
  wrap.className = 'ss-wrap dd-wrap';
  sel.parentNode.insertBefore(wrap, sel);
  wrap.appendChild(sel);
  sel.classList.add('ss-native');
  sel.setAttribute('aria-hidden', 'true');
  sel.tabIndex = -1;
  const inp = document.createElement('input');
  inp.type = 'text'; inp.className = 'ss-input dd-kontrol'; inp.autocomplete = 'off';
  inp.placeholder = 'Ketik untuk menyaring…';
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'false');
  inp.value = ssLabelTerpilih(sel);
  const list = document.createElement('div');
  list.className = 'ss-list dd-list'; list.setAttribute('role', 'listbox');
  wrap.appendChild(inp); wrap.appendChild(list);
  const buka = () => { ssTutupSemua(wrap); wrap.classList.add('terbuka'); inp.setAttribute('aria-expanded', 'true'); ddAturArah(wrap); ssRenderList(wrap, sel, inp); };
  const tutup = () => { wrap.classList.remove('terbuka'); inp.setAttribute('aria-expanded', 'false'); inp.value = ssLabelTerpilih(sel); };
  inp.addEventListener('focus', () => { if (wrap._ssBaruPilih) { wrap._ssBaruPilih = false; return; } buka(); inp.select(); });
  inp.addEventListener('click', () => { if (wrap._ssBaruPilih) { wrap._ssBaruPilih = false; return; } buka(); });
  inp.addEventListener('input', () => { wrap._ssAktif = 0; buka(); });
  inp.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) tutup(); }, 120));
  inp.addEventListener('keydown', e => {
    const hasil = wrap._ssHasil || [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!wrap.classList.contains('terbuka')) { buka(); return; }
      wrap._ssAktif = Math.max(0, Math.min(hasil.length - 1, (wrap._ssAktif || 0) + (e.key === 'ArrowDown' ? 1 : -1)));
      ssRenderList(wrap, sel, inp);
      const el = list.querySelector('.ss-item.aktif'); if (el) el.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (wrap.classList.contains('terbuka')) { e.preventDefault(); ssPilih(wrap, sel, inp, hasil[wrap._ssAktif] || hasil[0]); }
    } else if (e.key === 'Escape') { e.preventDefault(); tutup(); inp.blur(); }
    else if (e.key === 'Tab') tutup();
  });
  sel.addEventListener('change', () => ssSinkron(sel));
  return true;
}
/* --- v1.68 Dropdown saran seragam (pengganti datalist native) ---
   Akar keluhan Fayhsa: input+datalist di HP tidak menampilkan daftar
   saat diketuk (baru menyarankan sesudah mengetik, itu pun gaya
   bawaan peramban), jadi Pekerjaan/Pendidikan terlihat kosong
   berplaceholder saja, beda dengan select Agama. Kini semua
   input[list] dibungkus panel daftar yang sama persis dengan
   dropdown bisa-diketik select (ss-list/dd-item): ketuk langsung
   membuka seluruh daftar referensi, mengetik menyaring, memilih
   mengisi nilai. Isian bebas tetap boleh (nilai lama di luar daftar
   tidak hilang), nilai terkirim sama persis seperti sebelumnya.
   Daftar dibaca ULANG dari datalist tiap panel dibuka, jadi
   referensi yang baru tiba sesudah form dirender tetap tampil. */
function ddSaranOpsi(inp) {
  const dl = document.getElementById(inp.dataset.ddList || '');
  if (!dl) return [];
  return [...dl.options].map(o => ({ value: o.value, label: (o.label && o.label !== o.value) ? o.value + ' — ' + o.label : o.value }));
}
function ddSaranRender(wrap, inp, semuaOpsi) {
  const list = wrap.querySelector('.ss-list');
  const semua = semuaOpsi ? ddSaranOpsi(inp) : ssSaringOpsi(ddSaranOpsi(inp), inp.value);
  const hasil = semua.slice(0, 80);
  wrap._ddHasil = hasil;
  if (wrap._ddAktif == null || wrap._ddAktif >= hasil.length) wrap._ddAktif = hasil.findIndex(o => o.value === inp.value);
  list.innerHTML = (hasil.length
    ? hasil.map((o, i) => `<button type="button" class="ss-item dd-item${i === wrap._ddAktif ? ' aktif' : ''}${o.value === inp.value ? ' terpilih' : ''}" data-i="${i}" role="option">${esc(o.label) || '—'}</button>`).join('')
    : `<div class="ss-kosong dd-kosong">${ddSaranOpsi(inp).length ? 'Tidak ada pilihan yang cocok — isian bebas tetap bisa disimpan.' : 'Daftar pilihan belum termuat — ketik isian bebas, atau tutup dan buka lagi.'}</div>`)
    + (semua.length > hasil.length ? `<div class="ss-kosong dd-kosong">Menampilkan ${hasil.length} dari ${semua.length} pilihan — ketik untuk menyaring.</div>` : '');
  list.querySelectorAll('.ss-item').forEach(b => b.addEventListener('mousedown', e => {
    e.preventDefault();
    const o = hasil[Number(b.dataset.i)]; if (!o) return;
    inp.value = o.value;
    wrap._ddBaruPilih = true; wrap._ddAbaikanInput = true; // v1.68 event input programatik + fokus balik tidak membuka panel lagi
    wrap.classList.remove('terbuka'); inp.setAttribute('aria-expanded', 'false');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (document.body.contains(inp)) inp.focus();
  }));
}
function segarkanDropdownSaran(inp) {
  const wrap = inp && inp.closest('.ss-wrap');
  if (wrap && wrap.classList.contains('terbuka')) ddSaranRender(wrap, inp, false);
}
function jadikanDropdownSaran(inp) {
  if (!inp || inp.dataset.ddSaran || inp.type === 'hidden' || inp.disabled) return false;
  const dlId = inp.getAttribute('list');
  if (!dlId) return false;
  inp.dataset.ddSaran = '1';
  inp.dataset.ddList = dlId;
  inp.removeAttribute('list'); // panel sendiri menggantikan datalist native
  inp.classList.add('dd-saran-input', 'dd-kontrol');
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('role', 'combobox');
  inp.setAttribute('aria-expanded', 'false');
  const wrap = document.createElement('div');
  wrap.className = 'ss-wrap dd-wrap';
  inp.parentNode.insertBefore(wrap, inp);
  wrap.appendChild(inp);
  const list = document.createElement('div');
  list.className = 'ss-list dd-list';
  list.setAttribute('role', 'listbox');
  wrap.appendChild(list);
  const buka = (semuaOpsi) => {
    ssTutupSemua(wrap);
    wrap.classList.add('terbuka');
    inp.setAttribute('aria-expanded', 'true');
    ddAturArah(wrap);
    ddSaranRender(wrap, inp, semuaOpsi);
    // Referensi belum tiba/kosong: muat lalu gambar ulang panel yang
    // masih terbuka — daftar muncul tanpa menutup form.
    if (!ddSaranOpsi(inp).length && typeof pastikanRefForm === 'function') {
      pastikanRefForm().then(() => {
        if (wrap.classList.contains('terbuka') && document.body.contains(inp)) ddSaranRender(wrap, inp, semuaOpsi);
      }).catch(() => {});
    }
  };
  const tutup = () => { wrap.classList.remove('terbuka'); inp.setAttribute('aria-expanded', 'false'); };
  inp.addEventListener('focus', () => { if (wrap._ddBaruPilih) { wrap._ddBaruPilih = false; return; } buka(true); });
  inp.addEventListener('click', () => { if (wrap._ddBaruPilih) { wrap._ddBaruPilih = false; return; } if (!wrap.classList.contains('terbuka')) buka(true); });
  inp.addEventListener('input', () => { if (wrap._ddAbaikanInput) { wrap._ddAbaikanInput = false; return; } wrap._ddAktif = 0; buka(false); });
  inp.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) tutup(); }, 120));
  inp.addEventListener('keydown', e => {
    const hasil = wrap._ddHasil || [];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!wrap.classList.contains('terbuka')) { buka(true); return; }
      wrap._ddAktif = Math.max(0, Math.min(hasil.length - 1, (wrap._ddAktif || 0) + (e.key === 'ArrowDown' ? 1 : -1)));
      ddSaranRender(wrap, inp, false);
      const el = list.querySelector('.ss-item.aktif'); if (el) el.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && wrap.classList.contains('terbuka') && hasil[wrap._ddAktif]) {
      e.preventDefault();
      inp.value = hasil[wrap._ddAktif].value;
      wrap._ddAbaikanInput = true;
      tutup();
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (e.key === 'Escape') { tutup(); }
    else if (e.key === 'Tab') tutup();
  });
  return true;
}
/* --- Toolbar: pencarian menonjol, 2 filter utama, sisanya lanjutan --- */
function tbKontrol(tb) {
  return [...tb.querySelectorAll('select, input')].filter(el => !el.classList.contains('ss-input') && el.type !== 'hidden' && el.type !== 'file');
}
function tbDefault(el) {
  if (el.dataset.tbDefault != null) return el.dataset.tbDefault;
  let d = '';
  if (el.tagName === 'SELECT') { const kosong = [...el.options].find(o => o.value === ''); d = kosong ? '' : (el.options[0] ? el.options[0].value : ''); }
  else if (el.type === 'checkbox' || el.type === 'radio') d = '';
  else if (el.type === 'date' || el.type === 'month' || el.type === 'number') d = el.value;
  else d = '';
  el.dataset.tbDefault = d;
  return d;
}
function tbAktif(el) {
  if (el.type === 'checkbox' || el.type === 'radio') return el.checked;
  return String(el.value || '') !== String(tbDefault(el));
}
function tbLabelAktif(el) {
  if (el.tagName === 'SELECT') return ssLabelTerpilih(el);
  if (el.type === 'checkbox' || el.type === 'radio') { const l = el.closest('label'); return l ? l.textContent.trim() : 'Filter aktif'; }
  const wadah = el.closest('.search') || el.parentElement;
  const lab = wadah && wadah.querySelector('label');
  if (el.type === 'date' || el.type === 'month') return (lab ? lab.textContent.trim() + ': ' : '') + el.value;
  return 'Cari: ' + el.value;
}
function tbTerapkan(el) {
  el.dispatchEvent(new Event(el.type === 'text' || el.type === 'search' ? 'input' : 'change', { bubbles: true }));
  if (el.tagName === 'SELECT') ssSinkron(el);
}
function tbBersihkan(tb, el) {
  if (el.type === 'checkbox' || el.type === 'radio') el.checked = false;
  else el.value = tbDefault(el);
  tbTerapkan(el);
  // Kontrol tanpa handler sendiri (mis. pencarian Arsip) perlu tombol aksinya.
  if (!el.getAttribute('onchange') && !el.getAttribute('oninput')) {
    const aksi = tb.querySelector('.tb-aksi button, button.primary, button.ghost');
    if (aksi) aksi.click();
  }
  tbPerbaruiChip(tb);
}
function tbPerbaruiChip(tb) {
  const row = tb.querySelector('.tb-chiprow'); if (!row) return;
  const aktif = tbKontrol(tb).filter(tbAktif);
  row.innerHTML = aktif.length
    ? aktif.map((el, i) => `<button type="button" class="tb-chip" data-i="${i}" title="Hapus filter ini">${esc(tbLabelAktif(el))} <span aria-hidden="true">×</span></button>`).join('')
      + '<button type="button" class="tb-reset">Reset filter</button>'
    : '';
  row.classList.toggle('hidden', !aktif.length);
  row.querySelectorAll('.tb-chip').forEach(b => b.addEventListener('click', () => tbBersihkan(tb, aktif[Number(b.dataset.i)])));
  const reset = row.querySelector('.tb-reset');
  if (reset) reset.addEventListener('click', () => { const perluAksi = aktif.some(el => !el.getAttribute('onchange') && !el.getAttribute('oninput')); aktif.forEach(el => { if (el.type === 'checkbox' || el.type === 'radio') el.checked = false; else el.value = tbDefault(el); tbTerapkan(el); }); if (perluAksi) { const aksi = tb.querySelector('.tb-aksi button, button.primary, button.ghost'); if (aksi) aksi.click(); } tbPerbaruiChip(tb); });
  const lanjutan = tb.querySelector('.tb-lanjutan');
  const badge = tb.querySelector('.tb-toggle .tb-badge');
  if (badge && lanjutan) {
    const n = tbKontrol(lanjutan).filter(tbAktif).length;
    badge.textContent = n ? String(n) : '';
    badge.classList.toggle('hidden', !n);
  }
}
function rapikanToolbar(tb) {
  if (!tb || tb.dataset.tb135) return false;
  const anak = [...tb.children];
  if (!anak.length) return false;
  tb.dataset.tb135 = '1';
  tb.classList.add('tb-v135', 'noprint');
  const cari = anak.find(el => el.classList.contains('search'));
  const aksi = anak.filter(el => el.tagName === 'BUTTON' || el.classList.contains('btn-row'));
  const info = anak.filter(el => el.classList.contains('chip'));
  const filter = anak.filter(el => el !== cari && !aksi.includes(el) && !info.includes(el));
  const punyaSelect = el => el.tagName === 'SELECT' || !!el.querySelector(':scope > select, :scope > .ss-wrap > select');
  const utama = [];
  // Rentang tanggal Agenda/Pembimbingan: Dari+Sampai berdua filter
  // utama (tidak terbelah, tidak tersembunyi berdua di lanjutan).
  const rentang = filter.filter(el => el.querySelector('#agDari, #agSampai, #bimbDari, #bimbSampai'));
  if (rentang.length === 2) rentang.forEach(el => utama.push(el));
  else filter.filter(punyaSelect).slice(0, 2).forEach(el => utama.push(el));
  for (const el of filter) { if (utama.length >= 2) break; if (!utama.includes(el)) utama.push(el); }
  const lanjutan = filter.filter(el => !utama.includes(el));
  const buat = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  const barisCari = buat('tb-cari');
  const gridUtama = buat('tb-grid');
  const gridLanjutan = buat('tb-grid tb-lanjutan');
  const chipRow = buat('tb-chiprow hidden');
  if (cari) barisCari.appendChild(cari);
  let toggle = null;
  if (lanjutan.length) {
    toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'ghost sm tb-toggle';
    toggle.innerHTML = 'Filter lanjutan <span class="tb-badge hidden"></span><span class="tb-panah dd-panah" aria-hidden="true"></span>';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const buka = gridLanjutan.classList.toggle('hidden') === false;
      toggle.setAttribute('aria-expanded', String(buka));
    });
    barisCari.appendChild(toggle);
  }
  utama.forEach(el => gridUtama.appendChild(el));
  info.forEach(el => gridUtama.appendChild(el));
  if (aksi.length) { const w = buat('tb-aksi'); aksi.forEach(el => w.appendChild(el)); gridUtama.appendChild(w); }
  lanjutan.forEach(el => gridLanjutan.appendChild(el));
  const adaLanjutanAktif = lanjutan.some(el => [...el.querySelectorAll('select, input')].concat(el.matches('select, input') ? [el] : []).some(x => !x.classList.contains('ss-input') && tbAktif(x)));
  gridLanjutan.classList.toggle('hidden', !adaLanjutanAktif);
  if (toggle && adaLanjutanAktif) toggle.setAttribute('aria-expanded', 'true');
  tb.appendChild(barisCari);
  if (gridUtama.children.length) tb.appendChild(gridUtama);
  if (lanjutan.length) tb.appendChild(gridLanjutan);
  tb.appendChild(chipRow);
  tb.addEventListener('input', () => tbPerbaruiChip(tb));
  tb.addEventListener('change', () => tbPerbaruiChip(tb));
  tbPerbaruiChip(tb);
  return true;
}
/* --- Saran klien mirip saat mengetik nama di wizard (peringatan duplikat) --- */
// v1.86 (tambahan Fayhsa) — nama klien baru diketik: Bagian
// Registrasi/Admin TU melihat penanda klien lama bernama sama/
// mirip lengkap dengan detail kasus/perkara sebelumnya + tanggal
// pembimbingan yang lalu, lalu MEMILIH pakai klien lama itu
// (perkara baru di bawah klien sama) atau tetap buat baru bila
// orang berbeda. Tidak ada gabung otomatis. Peran lain tetap
// saran nama umum existing tanpa detail riwayat.
async function saranNamaWizard(inputId, boxId) {
  const inp = document.getElementById(inputId), box = document.getElementById(boxId);
  if (!inp || !box) return;
  const q = inp.value.trim();
  if (q.length < 3) { box.innerHTML = ''; return; }
  try {
    if (!bisaBagianRegistrasi()) {
      const d = await api('/api/klien/saran-nama?q=' + encodeURIComponent(q));
      const rows = (d && d.saran) || [];
      box.innerHTML = rows.length
        ? `<span class="hint" style="display:block;margin-top:4px">Klien mirip sudah ada: ${rows.map(k => `<b>${esc(k.nama)}</b> (${esc(noRegTampil(k) || '-')})`).join(' • ')} — periksa dulu sebelum membuat baru.</span>`
        : '';
      return;
    }
    const d = await api('/api/klien/cek-nama-lama?q=' + encodeURIComponent(q));
    const rows = (d && d.kandidat) || [];
    if (!rows.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="notice" style="margin-top:6px">
      <b>Nama ini pernah ada.</b> Periksa kasus sebelumnya — bila orang yang sama, pakai klien lama (perkara baru di bawah klien yang sama); bila orang berbeda, tetap buat klien baru. Tidak digabung otomatis.
      ${rows.map(k => {
        const pr = k.perkara_sebelumnya || {};
        const perkara = [pr.perkara_utama, pr.tindak_pidana, pr.pasal ? 'Pasal ' + pr.pasal : '', pr.uu].filter(Boolean).join(' • ');
        const pb = k.pembimbingan_lalu;
        return `<div style="border-top:1px solid var(--border,#e3e8ee);padding:8px 0">
        <b>${esc(k.nama)}</b> (${esc(noRegTampil(k) || '-')}) ${k.sama_persis ? '<span class="badge warn">Nama sama persis</span>' : '<span class="badge slate">Nama mirip</span>'}${k.residivis ? ' <span class="badge danger">Residivis (R)</span>' : ''}
        <div class="meta">${esc(k.kategori || '-')}${k.tgl_lahir ? ' • lahir ' + fmtTgl(k.tgl_lahir) : ''}</div>
        <div class="meta">Status: <b>${esc(k.keaktifan_label || k.status_klien || '-')}</b>${k.status_klien && k.keaktifan_label && k.status_klien !== k.keaktifan_label ? ' (' + esc(k.status_klien) + ')' : ''} • PK: <b>${esc(k.pk_nama || 'belum ditunjuk')}</b>${k.jenis_bimbingan ? ' • Jenis bimbingan: <b>' + esc([k.jenis_bimbingan.jenis, k.jenis_bimbingan.program ? programLabel(k.jenis_bimbingan.program) : ''].filter(Boolean).join(' — ') || '-') + '</b>' : ''}</div>
        ${perkara ? `<div class="meta">Perkara sebelumnya: <b>${esc(perkara)}</b>${pr.program ? ' • program ' + esc(programLabel(pr.program)) : ''}</div>` : ''}
        ${(k.kasus_sebelumnya || []).length ? `<div class="meta">Kasus sebelumnya: ${k.kasus_sebelumnya.map(x => esc([x.jenis || x.program || '-', x.tgl_mulai ? fmtTgl(x.tgl_mulai) : '', x.tgl_akhir ? 's.d. ' + fmtTgl(x.tgl_akhir) : '', x.status || ''].filter(Boolean).join(' '))).join(' • ')}</div>` : ''}
        ${(k.litmas_sebelumnya || []).length ? `<div class="meta">Litmas sebelumnya: ${k.litmas_sebelumnya.map(x => esc([x.jenis_litmas || 'Litmas', x.no_permintaan || '', x.tgl_permintaan ? fmtTgl(x.tgl_permintaan) : '', x.status || ''].filter(Boolean).join(' '))).join(' • ')}</div>` : ''}
        ${pb ? `<div class="meta">Pembimbingan yang lalu: <b>${esc([pb.jenis, programLabel(pb.program)].filter(Boolean).join(' — '))}</b> ${pb.tgl_mulai ? fmtTgl(pb.tgl_mulai) : '-'}${pb.tgl_akhir ? ' s.d. ' + fmtTgl(pb.tgl_akhir) : ''}${pb.status ? ' • ' + esc(pb.status) : ''}${pb.pk_nama ? ' • PK ' + esc(pb.pk_nama) : ''}</div>` : '<div class="meta">Belum ada pembimbingan tercatat.</div>'}
        <div class="btn-row" style="margin-top:6px"><button type="button" class="primary sm" onclick="pakaiKlienLamaWizard(${k.id}, ${JSON.stringify(k.nama).replace(/"/g, '&quot;')})">Pakai klien lama ini</button></div>
      </div>`; }).join('')}
      <div class="btn-row" style="margin-top:6px"><button type="button" class="ghost sm" onclick="document.getElementById('${boxId}').innerHTML=''">Orang berbeda — tetap buat klien baru</button></div>
    </div>`;
  } catch (e) { box.innerHTML = ''; }
}
function pakaiKlienLamaWizard(id, nama) {
  // Keputusan Registrasi (bukan gabung otomatis): beralih ke
  // mode Klien sudah ada dengan klien lama itu terpilih.
  if (document.getElementById('gkIsi')) {
    _gkMode = 'ada';
    openGantiKlienModalIsi(window._gkRegId, window._gkAsal);
    const sel = document.getElementById('gkKlienSel'), qEl = document.getElementById('gkKlienQ');
    if (sel) { sel.innerHTML = `<option value="${id}" selected>${esc(nama)}</option>`; sel.value = String(id); }
    if (qEl) { qEl.value = nama; qEl.dataset.pilihan = nama; }
    toast('Klien lama dipilih: ' + nama + ' — klik Ganti Klien untuk memakai.');
    return;
  }
  if (!REGW) REGW = freshRegW();
  REGW.modeKlien = 'ada';
  refreshRegWizard();
  const sel = document.getElementById('wKlienAdaSel'), qEl = document.getElementById('wKlienAdaQ');
  if (sel) { sel.innerHTML = `<option value="${id}" selected>${esc(nama)}</option>`; sel.value = String(id); }
  if (qEl) { qEl.value = nama; qEl.dataset.pilihan = nama; }
  toast('Klien lama dipilih: ' + nama + ' — lanjutkan, perkara baru di bawah klien yang sama.');
}
let _rapikanTimer = null;
/* ---------- v1.55 Mandatory seragam ----------
   Satu tanda bintang (.req), satu legenda per form/modal/wizard,
   satu validator sebelum simpan: field wajib kosong ditandai
   highlight + pesan per field + toast seragam, fokus ke field
   pertama. Berlaku wizard registrasi, semua modal, form menu.
   Kewajiban kondisional "(wajib bila …)" tidak diberi bintang —
   ditegakkan handler/server sesuai kondisinya. */
function labelWajibTeks(label) {
  return String(label.textContent || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().replace(/:$/, '');
}
function kontrolDariLabel(label) {
  if (label.htmlFor) { const el = document.getElementById(label.htmlFor); if (el) return el; }
  const dalam = label.querySelector('input,select,textarea');
  if (dalam) return dalam;
  let el = label.nextElementSibling;
  while (el) {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return el;
    const tersembunyi = el.querySelector && el.querySelector('select.picker-sel, .ss-wrap select');
    if (tersembunyi) return tersembunyi;
    const anak = el.querySelector && el.querySelector('input,select,textarea');
    if (anak) return anak;
    if (/^(LABEL|H1|H2|H3|H4|BUTTON)$/.test(el.tagName)) break;
    el = el.nextElementSibling;
  }
  const wadah = label.parentElement;
  if (wadah) {
    const radio = wadah.querySelector('.role-grid input[type="radio"], input[type="radio"]');
    if (radio && wadah.querySelector('.role-grid')) return radio;
    const picker = wadah.querySelector('select.picker-sel, .ss-wrap select');
    if (picker) return picker;
  }
  return null;
}
function kontrolTampil(kontrol) {
  if (!kontrol) return null;
  if (kontrol.classList && kontrol.classList.contains('picker-sel')) {
    const wrap = kontrol.parentElement && kontrol.parentElement.querySelector('.picker input');
    if (wrap) return wrap;
  }
  const ss = kontrol.closest && kontrol.closest('.ss-wrap');
  if (ss) return ss.querySelector('.ss-input') || kontrol;
  return kontrol;
}
function nilaiKontrol(kontrol) {
  if (!kontrol) return '';
  if (kontrol.type === 'radio') {
    const grup = document.querySelectorAll(`input[type="radio"][name="${CSS.escape(kontrol.name || '')}"]`);
    return [...grup].some(r => r.checked) ? 'terpilih' : '';
  }
  if (kontrol.type === 'checkbox') return kontrol.checked ? 'tercentang' : '';
  if (kontrol.type === 'file') return kontrol.files && kontrol.files.length ? 'berkas' : '';
  return String(kontrol.value ?? '').trim();
}
function pesanWajibUI(label, kontrol) {
  const pilih = kontrol && (kontrol.tagName === 'SELECT' || kontrol.type === 'radio' || kontrol.type === 'checkbox'
    || (kontrol.classList && kontrol.classList.contains('picker-sel')));
  return label + (pilih ? ' wajib dipilih.' : ' wajib diisi.');
}
function bersihkanTandaWajib(kontrol) {
  const tampil = kontrolTampil(kontrol);
  [kontrol, tampil].forEach(el => { if (el && el.classList) { el.classList.remove('invalid'); el.removeAttribute('aria-invalid'); } });
  const wadah = (tampil && tampil.parentElement) || (kontrol && kontrol.parentElement);
  const err = wadah && wadah.parentElement && wadah.parentElement.querySelector(':scope > .field-err');
  if (err) err.remove();
  const err2 = wadah && wadah.querySelector(':scope > .field-err');
  if (err2) err2.remove();
}
function tandaiWajib() {
  document.querySelectorAll('label .req').forEach(bintang => {
    const label = bintang.closest('label');
    if (!label || label.dataset.wajibSiap) return;
    const kontrol = kontrolDariLabel(label);
    label.dataset.wajibSiap = '1';
    if (!kontrol) return;
    kontrol.setAttribute('aria-required', 'true');
    const tampil = kontrolTampil(kontrol);
    if (tampil && tampil !== kontrol) tampil.setAttribute('aria-required', 'true');
  });
  const wadahSet = new Set();
  document.querySelectorAll('#modalBody, .wizard-body').forEach(w => wadahSet.add(w));
  document.querySelectorAll('form').forEach(f => {
    if (!f.closest('#modalBody, .wizard-body')) wadahSet.add(f);
  });
  wadahSet.forEach(w => {
    if (!w.querySelector('label .req')) return;
    if (w.querySelector(':scope > .wajib-legenda')) return;
    const p = document.createElement('p');
    p.className = 'wajib-legenda';
    p.innerHTML = '<span class="req">*</span> wajib diisi';
    w.insertBefore(p, w.firstChild);
  });
}
function fieldWajibDalam(scope, batasAkhir, batasAwal) {
  const hasil = [];
  const terlihat = new Set();
  scope.querySelectorAll('label .req').forEach(bintang => {
    const label = bintang.closest('label');
    if (!label) return;
    if (batasAkhir && !(label.compareDocumentPosition(batasAkhir) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    if (batasAwal && !(batasAwal.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    const kontrol = kontrolDariLabel(label);
    if (!kontrol || terlihat.has(kontrol)) return;
    terlihat.add(kontrol);
    if (kontrol.disabled) return;
    const tampil = kontrolTampil(kontrol);
    if (tampil && tampil.type !== 'hidden' && tampil.offsetParent === null
      && getComputedStyle(tampil).position !== 'fixed') return;
    hasil.push({ label: labelWajibTeks(label), kontrol, tampil });
  });
  return hasil;
}
function validasiWajibUI(scope, batasAkhir, batasAwal) {
  const kurang = fieldWajibDalam(scope, batasAkhir, batasAwal)
    .filter(f => !nilaiKontrol(f.kontrol));
  if (!kurang.length) return true;
  kurang.forEach(f => {
    const tampil = f.tampil || f.kontrol;
    tampil.classList.add('invalid');
    tampil.setAttribute('aria-invalid', 'true');
    const wadah = tampil.closest('.picker-wrap, .ss-wrap') || tampil.parentElement;
    const induk = wadah && wadah.parentElement;
    if (induk && !induk.querySelector(':scope > .field-err')) {
      const p = document.createElement('p');
      p.className = 'field-err';
      p.textContent = pesanWajibUI(f.label, f.kontrol);
      induk.insertBefore(p, wadah.nextSibling);
    }
  });
  const pertama = kurang[0];
  toast(kurang.length === 1
    ? pesanWajibUI(pertama.label, pertama.kontrol)
    : `Ada ${kurang.length} isian wajib yang belum lengkap: ${kurang.map(f => f.label).join(', ')}.`, 'err');
  const target = pertama.tampil || pertama.kontrol;
  if (target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (target.focus) target.focus({ preventScroll: true });
  return false;
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const btn = e.target.closest && e.target.closest('button');
    if (!btn || btn.disabled) return;
    const teks = String(btn.textContent || '').trim();
    const utama = btn.classList.contains('primary') || btn.classList.contains('gold');
    if (!utama || btn.classList.contains('sm')) return;
    let lolos = true;
    const wizardFoot = btn.closest('.wizard-foot');
    const modalFoot = btn.closest('#modalFoot');
    const wizardBody = document.querySelector('.wizard-body');
    if (wizardFoot && wizardBody) {
      const adaSimpanSendiri = [...wizardBody.querySelectorAll('button.primary, button.gold')]
        .some(b => !b.classList.contains('sm'));
      if (!(adaSimpanSendiri && /^Lanjut/.test(teks))) lolos = validasiWajibUI(wizardBody);
    } else if (modalFoot) {
      const body = document.getElementById('modalBody');
      if (body) lolos = validasiWajibUI(body);
    } else {
      const wadah = btn.closest('.wizard-body, #modalBody');
      if (wadah) {
        const tombolUtama = [...wadah.querySelectorAll('button.primary, button.gold')]
          .filter(b => !b.classList.contains('sm') && b !== btn
            && (b.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING));
        lolos = validasiWajibUI(wadah, btn, tombolUtama[tombolUtama.length - 1] || null);
      } else {
        const form = btn.closest('form');
        const kartu = btn.closest('.card');
        if (form) lolos = validasiWajibUI(form);
        else if (kartu && /simpan|terapkan|kirim|catat|proses/i.test(teks) && !teks.startsWith('+')) {
          lolos = validasiWajibUI(kartu);
        }
      }
    }
    if (!lolos) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('submit', e => {
    if (e.target && e.target.tagName === 'FORM' && !validasiWajibUI(e.target)) {
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
  ['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
    const el = e.target;
    if (el && el.classList && (el.classList.contains('invalid') || el.getAttribute('aria-required'))) {
      bersihkanTandaWajib(el);
      const ss = el.closest && el.closest('.ss-wrap');
      if (ss) { const sel = ss.querySelector('select'); if (sel) bersihkanTandaWajib(sel); }
      const picker = el.closest && el.closest('.picker-wrap');
      if (picker) { const sel = picker.querySelector('select.picker-sel'); if (sel) bersihkanTandaWajib(sel); }
    }
  }, true));
}
function rapikanUI() {
  document.querySelectorAll('.toolbar, .ref-toolbar').forEach(rapikanToolbar);
  document.querySelectorAll('select').forEach(sel => { if (!jadikanSearchableSelect(sel) && sel.dataset.ss) ssSinkron(sel); });
  document.querySelectorAll('input[list]').forEach(jadikanDropdownSaran); // v1.68
  tandaiWajib();
  siapkanAnimasiGulirV201(document.getElementById('appView')); // v2.01
}
function jadwalkanRapikanUI() { clearTimeout(_rapikanTimer); _rapikanTimer = setTimeout(rapikanUI, 30); }
if (typeof document !== 'undefined' && document.body) {
  new MutationObserver(jadwalkanRapikanUI).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', e => { if (!e.target.closest('.ss-wrap')) ssTutupSemua(null); });
  jadwalkanRapikanUI();
}
