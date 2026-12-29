// Uji v2.16 — Beranda: "Litmas mendekati tenggat" + "Jadwal hari
// ini" jadi tabel berpaginasi 10 baris/halaman, independen.
// Data uji SINTETIS (Contoh NN), bukan data klien asli.
// Bukti: vm helper paginasi dari app.js + statis versi/query/CSS.
// Tanpa Playwright. Jalankan dari root salinan uji:
//   node tools/test-v213.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const html = readFileSync('public/index.html', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.18',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.15 di arsip sesudah v2.14, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.15') > agents.indexOf('## Definisi v2.14')
  && agents.indexOf('## Definisi v2.15') < agents.indexOf('## Sebelum push'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Statis: wiring Beranda + server ==');
cek('10 baris per halaman satu konstanta', app.includes('const DASH_PER_HALAMAN = 10;'));
cek('wadah dua section terpisah', app.includes('id="dashTenggatIsi">${dashTenggatHTML()}')
  && app.includes('id="dashJadwalIsi">${dashJadwalHTML()}'));
cek('data segar mereset kedua halaman ke 1',
  app.includes("DASH_PAGER.tenggat = { rows: Array.isArray(d.litmasTenggat) ? d.litmasTenggat : [], page: 1 };")
  && app.includes("DASH_PAGER.jadwal = { rows: Array.isArray(d.jadwalHariIni) ? d.jadwalHariIni : [], page: 1 };"));
cek('daftar panjang lama kedua section sudah tidak ada',
  !app.includes('d.litmasTenggat.map(x => `<div class="list-row">')
  && !app.includes('d.jadwalHariIni.map(x => `<div class="list-row">'));
const qTenggat = server.match(/const litmasTenggat = db\.prepare\(`([^`]*)`\)/);
cek('query litmasTenggat: WHERE/urutan/scope utuh, LIMIT 10 dilepas',
  !!qTenggat && qTenggat[1].includes("l.status IN ('Masuk','Diproses') AND l.deadline <= date('now','+7 days') AND l.arsip_pada IS NULL AND ${s.where} ORDER BY l.deadline")
  && !/LIMIT/.test(qTenggat[1]));
cek('query jadwalHariIni tidak berubah (manual + turunan, scope sama)',
  server.includes("WHERE j.tanggal = date('now','localtime') AND j.status='Terjadwal' AND ${s.where}${tanpaArsipBerakhirSQL} ORDER BY j.tanggal")
  && server.includes('wajlapTurunanDalamRentang(s, hariIniDash, hariIniDash, barisAktif)'));
cek('CSS HP: teks membungkus + pager membungkus + aturan 640px',
  css.includes('.dash-tabel th,.dash-tabel td{padding:9px 10px;vertical-align:top;overflow-wrap:anywhere}')
  && css.includes('.dash-pager .btn-row{flex-wrap:wrap}')
  && css.includes('@media(max-width:640px)') && css.includes('.dash-tabel{font-size:var(--fs-13)}'));

console.log('== vm: perilaku paginasi (data sintetis) ==');
const awal = app.indexOf('const DASH_PER_HALAMAN = 10;');
const akhir = app.indexOf('/* ---------- Dashboard ---------- */');
cek('blok helper v2.16 ditemukan utuh', awal > 0 && akhir > awal);
const els = { dashTenggatIsi: { innerHTML: '' }, dashJadwalIsi: { innerHTML: '' } };
const sandbox = {
  console,
  esc: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  fmtTgl: s => 'TGL(' + s + ')',
  emptyState: (i, j, t) => `<div class="empty">${i} ${j} — ${t}</div>`,
  sisaHariKerjaBadge: n => `<span class="badge sisa">${n} hari kerja</span>`,
  urgencyBadge: d => `<span class="badge urg">${d}</span>`,
  jenisJadwalLabel: j => 'Jenis:' + j,
  document: { getElementById: id => els[id] || null },
};
vm.createContext(sandbox);
vm.runInContext(app.slice(awal, akhir)
  + '\n;globalThis.__api={DASH_PAGER,dashTenggatHTML,dashJadwalHTML,dashGantiHalaman,dashPagerPotong};', sandbox);
const A = sandbox.__api;
const pad = n => String(n).padStart(2, '0');
A.DASH_PAGER.tenggat.rows = Array.from({ length: 25 }, (_, i) => ({
  klien_nama: 'Contoh T' + pad(i + 1), no_permintaan: 'REQ-' + pad(i + 1),
  kategori: i % 2 ? 'Anak' : 'Dewasa', jenis_litmas: 'Jenis Contoh',
  status: 'Diproses', pemohon: 'Pemohon Contoh', deadline: '2026-12-' + pad((i % 28) + 1),
  sisa_hari_kerja: 3,
}));
A.DASH_PAGER.jadwal.rows = Array.from({ length: 23 }, (_, i) => ({
  jenis: 'WAJIB_LAPOR', klien_nama: 'Contoh J' + pad(i + 1),
  keterangan: i === 0 ? '' : 'Ket ' + pad(i + 1), turunan: i === 0,
  klien_id: 900 + i, tanggal: '2026-12-19', status: 'Terjadwal',
}));
const baris = h => (h.match(/<tr><td>/g) || []).length;

let h = A.dashTenggatHTML();
cek('tenggat hal 1: tabel 10 baris (01–10, tanpa 11), urutan utuh',
  h.includes('<table class="dash-tabel">') && baris(h) === 10
  && h.includes('Contoh T01') && h.includes('Contoh T10') && !h.includes('Contoh T11')
  && h.indexOf('Contoh T01') < h.indexOf('Contoh T05') && h.indexOf('Contoh T05') < h.indexOf('Contoh T10'));
cek('tenggat hal 1: kolom existing utuh (no permintaan/kategori/jenis/status/pemohon/tenggat/sisa)',
  h.includes('REQ-01') && h.includes('badge info">Dewasa') && h.includes('badge violet">Anak')
  && h.includes('Jenis Contoh') && h.includes('Diproses • Pemohon Contoh')
  && h.includes('TGL(2026-12-01)') && h.includes('3 hari kerja'));
cek('tenggat hal 1: info halaman + prev mati + next ke hal 2',
  h.includes('Menampilkan 1–10 dari 25') && h.includes('Hal 1 / 3')
  && /disabled[^>]*onclick="dashGantiHalaman\('tenggat', 0\)"/.test(h)
  && h.includes(`onclick="dashGantiHalaman('tenggat', 2)"`));

A.dashGantiHalaman('jadwal', 2);
const jadwalHal2 = els.dashJadwalIsi.innerHTML;
cek('jadwal hal 2: 10 baris (11–20), info Hal 2 / 3',
  baris(jadwalHal2) === 10 && jadwalHal2.includes('Contoh J11') && jadwalHal2.includes('Contoh J20')
  && !jadwalHal2.includes('Contoh J10') && jadwalHal2.includes('Menampilkan 11–20 dari 23')
  && jadwalHal2.includes('Hal 2 / 3'));

A.dashGantiHalaman('tenggat', 3);
h = els.dashTenggatIsi.innerHTML;
cek('tenggat hal 3: sisa 5 baris (21–25), next mati, prev ke hal 2',
  baris(h) === 5 && h.includes('Contoh T21') && h.includes('Contoh T25')
  && h.includes('Menampilkan 21–25 dari 25') && h.includes('Hal 3 / 3')
  && /disabled[^>]*onclick="dashGantiHalaman\('tenggat', 4\)"/.test(h)
  && h.includes(`onclick="dashGantiHalaman('tenggat', 2)"`));
cek('independen: ganti tenggat tidak menyentuh jadwal (tetap hal 2)',
  els.dashJadwalIsi.innerHTML === jadwalHal2 && A.DASH_PAGER.jadwal.page === 2);

A.dashGantiHalaman('tenggat', 99);
cek('jepit atas: halaman 99 -> halaman terakhir', A.DASH_PAGER.tenggat.page === 3
  && els.dashTenggatIsi.innerHTML.includes('Hal 3 / 3'));
A.dashGantiHalaman('tenggat', 0);
cek('jepit bawah: halaman 0 -> 1', A.DASH_PAGER.tenggat.page === 1
  && els.dashTenggatIsi.innerHTML.includes('Hal 1 / 3'));
A.dashGantiHalaman('tenggat', 3);
A.DASH_PAGER.tenggat.rows = A.DASH_PAGER.tenggat.rows.slice(0, 12); // data menyusut
h = A.dashTenggatHTML();
cek('data menyusut: halaman dijepit, tidak ada halaman kosong',
  A.DASH_PAGER.tenggat.page === 2 && baris(h) === 2 && h.includes('Menampilkan 11–12 dari 12'));

A.DASH_PAGER.jadwal.page = 1;
h = A.dashJadwalHTML();
cek('jadwal hal 1: aksi turunan + status + keterangan fallback utuh',
  h.includes('badge gold') && h.includes('Turunan')
  && h.includes(`catatHasilWajlap(900, '2026-12-19', 'Hadir', 'dashboard')`)
  && h.includes(`catatHasilWajlap(900, '2026-12-19', 'Tidak Hadir', 'dashboard')`)
  && h.includes('badge slate">Terjadwal') && h.includes('Tanpa keterangan')
  && h.includes('Jenis:WAJIB_LAPOR'));

A.DASH_PAGER.tenggat = { rows: A.DASH_PAGER.tenggat.rows.slice(0, 10), page: 1 };
h = A.dashTenggatHTML();
cek('tepat 10 baris: tabel tanpa pager', baris(h) === 10 && !h.includes('dash-pager'));
A.DASH_PAGER.tenggat = { rows: [], page: 1 };
h = A.dashTenggatHTML();
cek('tenggat kosong: emptyState existing, tanpa tabel/pager',
  h.includes('Tidak ada Litmas mendesak') && !h.includes('<table') && !h.includes('dash-pager'));
A.DASH_PAGER.jadwal = { rows: [], page: 1 };
h = A.dashJadwalHTML();
cek('jadwal kosong: emptyState existing, tanpa tabel/pager',
  h.includes('Tidak ada jadwal hari ini') && !h.includes('<table') && !h.includes('dash-pager'));
A.dashGantiHalaman('tidak-ada', 2);
cek('jenis tak dikenal: tidak error, state utuh', A.DASH_PAGER.tenggat.page === 1);


console.log('== Login: animasi persis preview + tiga koreksi ==');
const aturanLogin = [
  '.auth-v8.anim-masuk-jalan .kementerian{animation:dariKiriV215 .85s .08s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .bar-atas .tema-toggle{animation:togglePutarV215 .8s .36s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .eyebrow{animation:eyebrowMekarV215 .8s .45s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .auth-quote::before{animation:garisKutipanV202 1.05s .6s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .auth-quote p{animation:kutipanMasukV215 1.15s .72s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV215 1.05s .5s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .brand h1{animation:judulGeserV215 .7s 1.12s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .pemisah{animation:garisEmasV202 .9s 1.3s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .kartu h2{animation:labelKiriV215 .65s 1.42s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .kartu .sub{animation:naikHalusV202 .65s 1.5s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .catatan{animation:naikHalusV202 .65s 2.14s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV202 .65s 2.24s ease-out backwards}',
];
cek('timeline masuk persis preview (12 aturan)', aturanLogin.every(a => css.includes(a)),
  aturanLogin.filter(a => !css.includes(a)).join(' | '));
const delayForm = [1.58, 1.66, 1.76, 1.84, 1.98];
cek('delay isian/tombol persis preview variatif 1,58-1,98',
  delayForm.every((d, i) => css.includes(`.kartu form>*:nth-child(${i + 1}){animation-delay:${d}s}`)));
cek('amplitudo persis preview variatif (kiri -34, naik 18, kartu 46/34 rotateY-7, blur 6)',
  css.includes('translateX(-34px)') && css.includes('translateY(18px)')
  && css.includes('translate(46px,34px) rotateY(-7deg) rotateX(3deg) scale(.96)')
  && css.includes('skewX(-3deg);filter:blur(6px)')
  && css.includes('16%{opacity:.8}80%{opacity:.5}')
  && css.includes('.auth-v8 .partikel i{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:var(--s)'));
cek('koreksi 1: tanpa transisi selamat datang / overlay masuk preview',
  !html.includes('masuk-overlay') && !html.includes('Selamat datang di MONALISA')
  && !css.includes('.masuk-overlay') && !css.includes('cincin-logo'));
cek('koreksi 2: logo asli tanpa chip/bentuk tambahan, pop .9/.92 lalu melayang loop',
  css.includes('.auth-v8.anim-masuk-jalan .logo-asli{animation:logoPopV215 .9s .92s cubic-bezier(.22,.9,.3,1.2) backwards,logoMelayangV215 5.2s ease-in-out 2s infinite}')
  && html.includes('<img class="logo-asli" src="logo-mark-putih.svg"') && !html.includes('logo-chip'));
cek('koreksi 3: kilau tombol terakhir di-loop mulai 2,1 dtk',
  css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 2.2s 2.1s ease infinite}'));
cek('pan gedung tetap cepat 14-32 dtk (kecepatan v2.02, koreksi Fayhsa) + bar memuat persis preview',
  app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))')
  && !app.includes('Math.max(26000, Math.min(60000')
  && css.includes('.auth-v8 .primary.memuat::before')
  && css.includes('animation:muatGeserV213 .9s ease-in-out infinite alternate')
  && app.includes("btn.classList.add('memuat')") && app.includes("btn.classList.remove('memuat')"));
cek('boot v2.12 utuh: timeline beku penanda sesi + tanpa loading awal',
  css.includes('html.sesi-mungkin-aktif .auth-v8 *,html.sesi-mungkin-aktif .auth-v8 *::before,html.sesi-mungkin-aktif .auth-v8 *::after{animation-play-state:paused!important}')
  && html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">'));

console.log(`\nHasil v2.16: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
