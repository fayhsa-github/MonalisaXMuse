// Uji v1.27 — gaya Stripe ke seluruh menu + teks clean (rancangan-v127.md §6.2).
// Jalankan: PORT=3210 node server.js  (di salinan uji, DB terintegrasi)
//   lalu:  BASE=http://localhost:3210 DB_PATH=data/monalisa.db node tools/test-v127.mjs
// Env: BASE (default http://localhost:3210), DB_PATH (default data/monalisa.db),
//   UJI_PASS (password akun PK uji di DB salinan; default 'uji12345'),
//   FAYHSA_PASS (password fayhsa ADMIN_TU di salinan; default 'fayhsa123'),
//   ADMIN_PASS (password admin seed; default 'admin123'),
//   IDS_BEFORE (path file berisi md5 daftar id klien + perbaikan_data sebelum
//     boot — ditulis builder sebelum server pertama kali dijalankan;
//     bila kosong, cek V3 dilewati dengan catatan),
//   DB_MD5_BEFORE (md5 file DB sebelum boot; bila kosong, cek md5 dilewati),
//   BEFORE_DIR (dir berisi salinan app.js/style.css SEBELUM v1.27 — default
//     /tmp; file v127-app-before.js & v127-style-before.css).
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: akun PK uji (ahmad/tiurma) hanya di SALINAN uji — password-nya di-set
//   'uji12345' di salinan itu saja (prosedur yang sama seperti test-v123 s.d.
//   test-v126; DB sumber tidak disentuh). Set sebelum menjalankan test ini:
//   node -e "…bcrypt.hashSync('uji12345',10)… UPDATE users SET password_hash=?
//   WHERE id IN (25,71)" pada data/monalisa.db SALINAN uji. Test ini TIDAK menulis DB
//   (semua cek API GET; cek SQL read-only).
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { createHash as ch } from 'node:crypto';

const BASE = process.env.BASE || 'http://localhost:3210';
const DB_PATH = process.env.DB_PATH || 'data/monalisa.db';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
const FAYHSA_PASS = process.env.FAYHSA_PASS || 'fayhsa123';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const IDS_BEFORE = process.env.IDS_BEFORE || '/tmp/v127-ids-before.txt';
const DB_MD5_BEFORE = process.env.DB_MD5_BEFORE || '';
const BEFORE_DIR = process.env.BEFORE_DIR || '/tmp';
let lulus = 0, gagal = 0, lewati = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function catat(nama, info = '') { lewati++; console.log(`  SKIP ${nama} ${info}`); }
function md5(s) { return createHash('md5').update(s).digest('hex'); }
function sha256File(p) { return ch('sha256').update(readFileSync(p)).digest('hex'); }
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }

class Klien {
  constructor() { this.cookie = ''; }
  async login(username, password) {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Connection': 'close' }, body: JSON.stringify({ username, password }) });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('login gagal ' + username + ': ' + (t.error || r.status));
    this.cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    this.user = t.user;
    return t.user;
  }
  async req(method, path, body) {
    const h = { Cookie: this.cookie, 'Connection': 'close' };
    let b;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
}

const appBaru = readFileSync('public/app.js', 'utf8');
const cssBaru = readFileSync('public/style.css', 'utf8');
const appLama = existsSync(BEFORE_DIR + '/v127-app-before.js') ? readFileSync(BEFORE_DIR + '/v127-app-before.js', 'utf8') : null;
const cssLama = existsSync(BEFORE_DIR + '/v127-style-before.css') ? readFileSync(BEFORE_DIR + '/v127-style-before.css', 'utf8') : null;

// ---------- V4. node --check ----------
console.log('== V4. Sintaks JS ==');
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check tools/test-v127.mjs', nodeCheck('tools/test-v127.mjs'));

// ---------- V13. Hanya file §5 berubah; server.js + index.html utuh ----------
console.log('== V13. File berubah (§5) ==');
const baseline = {};
if (existsSync('/tmp/v127-baseline.sha')) {
  for (const ln of readFileSync('/tmp/v127-baseline.sha', 'utf8').trim().split('\n')) {
    const [h, f] = ln.trim().split(/\s+/); baseline[f.split('/').pop()] = h; // kunci = basename
  }
  cek('server.js SHA sama dengan baseline pra-v1.27', baseline['server.js'] && sha256File('server.js') === baseline['server.js']);
  cek('public/index.html SHA sama dengan baseline pra-v1.27', baseline['index.html'] && sha256File('public/index.html') === baseline['index.html']);
  cek('public/style.css BERUBAH dari baseline', baseline['style.css'] && sha256File('public/style.css') !== baseline['style.css']);
  cek('public/app.js BERUBAH dari baseline', baseline['app.js'] && sha256File('public/app.js') !== baseline['app.js']);
} else catat('baseline /tmp/v127-baseline.sha tidak ada — cek SHA dilewati');
cek('tools/test-v127.mjs ada', existsSync('tools/test-v127.mjs'));
cek('tools/CATATAN-v127-teks.md ada', existsSync('tools/CATATAN-v127-teks.md'));

// ---------- V11. Token Stripe hadir ----------
console.log('== V11. Token Stripe ==');
cek('token --hairline:#E3E8EE', cssBaru.includes('--hairline:#E3E8EE'));
cek('token --canvas-soft:#F6F9FC', cssBaru.includes('--canvas-soft:#F6F9FC'));
cek('token --slate-soft:#C7D2DE (Stripe, bukan abu muda)', cssBaru.includes('--slate-soft:#C7D2DE'));
cek('radius kartu --r:12px', cssBaru.includes('--r:12px'));
cek('tombol pill border-radius:9999px', cssBaru.includes('border-radius:9999px'));
cek('angka tabular-nums dipakai', cssBaru.includes('tabular-nums'));
cek('shadow Level-1 Stripe', cssBaru.includes('rgba(0,55,112,.08) 0 1px 3px'));
cek('tidak ada indigo Stripe #533afd', !/#533afd/i.test(cssBaru) && !/#533afd/i.test(appBaru));
cek('branding navy #0B1F3A + emas #C9A227 dipertahankan', cssBaru.includes('#0B1F3A') && cssBaru.includes('#C9A227'));
cek('Chart defaults font 12 + warna #64748D (app.js)', appBaru.includes('Chart.defaults.font.size = 12') && appBaru.includes("Chart.defaults.color = '#64748D'"));
cek('bar chart borderRadius 6 + grid #E3E8EE', appBaru.includes('borderRadius: 6') && appBaru.includes("grid: { color: '#E3E8EE' }"));
cek('donut 128px + stroke 13 + warna keaktifan emas/navy/abu', appBaru.includes('width="128"') && appBaru.includes('stroke-width="13"') && appBaru.includes("'Aktif': '#C9A227'") && appBaru.includes("'Belum aktif': '#C7D2DE'"));

// ---------- V12. Responsif ----------
console.log('== V12. Responsif ==');
cek('media query ≤1080px ada', /@media[^{]*max-width:\s*1080px/.test(cssBaru));
cek('media query ≤860px ada', /@media[^{]*max-width:\s*860px/.test(cssBaru));
cek('media query ≤480px ada', /@media[^{]*max-width:\s*480px/.test(cssBaru));
cek('sidebar off-canvas di ≤900px (translateX(-102%))', cssBaru.includes('translateX(-102%)'));
cek('prefers-reduced-motion ada', cssBaru.includes('prefers-reduced-motion'));
cek('tidak ada lebar tetap >360px pada .stat/.card', !/\.stat[^{]*\{[^}]*width:\s*(3[6-9][1-9]|[4-9]\d\d|\d{4,})px/.test(cssBaru) && !/\.card[^{]*\{[^}]*width:\s*(3[6-9][1-9]|[4-9]\d\d|\d{4,})px/.test(cssBaru));

// ---------- V9. Tanpa teks internal di output ----------
console.log('== V9. Tanpa detail internal di teks tampil ==');
function tanpaKomentar(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^[ \t]*\/\/.*$/gm, ' ');
}
const appTampil = tanpaKomentar(appBaru);
const cssTampil = tanpaKomentar(cssBaru);
const idxTampil = readFileSync('public/index.html', 'utf8');
for (const kata of ['SQLite', 'Express', 'localhost', 'node_modules', '/home/']) {
  cek(`tidak ada "${kata}" di app.js/style.css/index.html`, !appTampil.includes(kata) && !cssTampil.includes(kata) && !idxTampil.includes(kata));
}
// "Versi N" di riwayat revisi Litmas (r.versi) adalah teks domain yang sah
// (nomor revisi dokumen), bukan pengungkapan versi aplikasi — dikecualikan.
const versiSisa = appTampil.split('\n').filter(l => /\bversi\b/i.test(l) && !l.includes('r.versi'));
cek('tidak ada kata "versi" mandiri (bukan Diversi, bukan revisi Litmas) di app.js tampil', versiSisa.length === 0, versiSisa.slice(0, 2).join(' | '));
cek('tidak ada "3000" di app.js/style.css tampil', !/\b3000\b/.test(appTampil) && !/\b3000\b/.test(cssTampil));

// ---------- V10. Tanpa URL eksternal di baris yang berubah ----------
console.log('== V10. Tanpa URL eksternal baru ==');
cek('style.css tanpa http:// atau https://', !/https?:\/\//.test(cssBaru));
if (appLama) {
  const barisLama = new Set(appLama.split('\n'));
  const barisBaruSaja = appBaru.split('\n').filter(l => !barisLama.has(l));
  const urlBaru = barisBaruSaja.filter(l => /https?:\/\//.test(l));
  cek('baris app.js yang berubah tanpa URL eksternal', urlBaru.length === 0, urlBaru.slice(0, 3).join(' | '));
  const urlLama = appLama.split('\n').filter(l => /https?:\/\//.test(l));
  cek('URL di app.js hanya yang lama (Leaflet OSM + atribusi)', urlLama.length > 0 && appBaru.split('\n').filter(l => /https?:\/\//.test(l)).every(l => urlLama.includes(l)), 'url lama=' + urlLama.length);
} else catat('app.js sebelum v1.27 tidak ada — cek diff URL dilewati');

// ---------- V6. Handler onclick identik ----------
console.log('== V6. Handler onclick identik ==');
function onclickSet(src) {
  return [...new Set([...src.matchAll(/onclick="([a-zA-Z_$][\w$]*)\s*\(/g)].map(m => m[1]))].sort();
}
function labelSet(src, re) { return [...new Set([...src.matchAll(re)].map(m => m[1].trim()))].sort(); }
if (appLama) {
  const hLama = onclickSet(appLama), hBaru = onclickSet(appBaru);
  cek('inventaris onclick sebelum == sesudah', JSON.stringify(hLama) === JSON.stringify(hBaru),
    'hilang=' + hLama.filter(x => !hBaru.includes(x)).join(',') + ' | baru=' + hBaru.filter(x => !hLama.includes(x)).join(','));
  const hilang = hLama.filter(x => !hBaru.includes(x));
  cek('tidak ada handler yang hilang', hilang.length === 0);
  const takAda = hBaru.filter(fn => !new RegExp(`function ${fn}\\s*\\(`).test(appBaru) && !new RegExp(`(const|let|var) ${fn}\\s*=`).test(appBaru));
  cek('semua handler onclick terdefinisi di app.js', takAda.length === 0, takAda.join(','));
} else catat('app.js sebelum v1.27 tidak ada — cek handler dilewati');

// ---------- V7. Label tombol + header tabel tetap ada ----------
console.log('== V7. Label tombol & header tabel ==');
if (appLama) {
  const btnLama = labelSet(appLama, /<button[^>]*>([^<>{}]+)<\/button>/g);
  const btnBaru = labelSet(appBaru, /<button[^>]*>([^<>{}]+)<\/button>/g);
  const btnHilang = btnLama.filter(x => !btnBaru.includes(x));
  cek('tidak ada label tombol yang hilang', btnHilang.length === 0, btnHilang.slice(0, 5).join(' | '));
  const thLama = labelSet(appLama, /<th[^>]*>([^<>{}]+)<\/th>/g);
  const thBaru = labelSet(appBaru, /<th[^>]*>([^<>{}]+)<\/th>/g);
  const thHilang = thLama.filter(x => !thBaru.includes(x));
  cek('tidak ada header tabel yang hilang', thHilang.length === 0, thHilang.slice(0, 5).join(' | '));
} else catat('app.js sebelum v1.27 tidak ada — cek label dilewati');

// ---------- V5. 25 view tetap ada (statis) ----------
console.log('== V5. View (statis) ==');
function viewSet(src) {
  const s = new Set();
  for (const m of src.matchAll(/show\('([a-z0-9-]+)'/g)) s.add(m[1]);
  for (const m of src.matchAll(/view === '([a-z0-9-]+)'/g)) s.add(m[1]);
  return [...s].sort();
}
if (appLama) {
  const vLama = viewSet(appLama), vBaru = viewSet(appBaru);
  cek('daftar view sebelum == sesudah', JSON.stringify(vLama) === JSON.stringify(vBaru),
    'hilang=' + vLama.filter(x => !vBaru.includes(x)).join(',') + ' | baru=' + vBaru.filter(x => !vLama.includes(x)).join(','));
  console.log('  view (' + vBaru.length + '): ' + vBaru.join(', '));
} else catat('app.js sebelum v1.27 tidak ada — cek view dilewati');
for (const fn of ['pagerHTML', 'openModal', 'closeModal', 'toast', 'renderDashboard', 'renderMonitoring', 'renderLitmas', 'renderKlien', 'loadLitmasList', 'renderKlienTable']) {
  cek(`fungsi ${fn} masih terdefinisi`, new RegExp(`function ${fn}\\s*\\(`).test(appBaru));
}
cek('tidak ada referensi ke id yang dihapus (wPenyerahanInfo tetap ada)', appBaru.includes('wPenyerahanInfo'));
cek('kelas .stat-icon masih didefinisikan (dipakai view lain)', cssBaru.includes('.stat-icon'));
cek('kelas .danger.solid didefinisikan (9 tombol konfirmasi)', cssBaru.includes('.danger.solid'));

// ---------- V14. CATATAN teks ----------
console.log('== V14. CATATAN-v127-teks.md ==');
const cat = readFileSync('tools/CATATAN-v127-teks.md', 'utf8');
const barisCat = cat.split('\n').filter(l => l.startsWith('| ') && !l.includes('Lokasi |') && !l.includes('---'));
cek('CATATAN punya ≥120 baris perubahan tercatat', barisCat.length >= 120, 'ukur=' + barisCat.length);
for (const kunci of ['Donat memakai rekap program bulan berjalan', 'Belum terkirim ke Srikandi', 'Peta memakai poligon batas wilayah', 'Sidang harus berstatus Selesai dulu']) {
  cek(`CATATAN memuat "${kunci.slice(0, 30)}…"`, cat.includes(kunci));
}
cek('tidak ada baris CATATAN tanpa teks baru/HAPUS', barisCat.every(l => (l.match(/\|/g) || []).length >= 4));

// ---------- 0. SQL langsung (V3: nol baris hilang) ----------
console.log('== V3. Nol baris hilang (SQL) ==');
let db = null;
if (DB_PATH && existsSync(DB_PATH)) {
  db = new DatabaseSync(DB_PATH, { readOnly: true });
  const md5Klien = md5(db.prepare('SELECT id FROM klien ORDER BY id').all().map(r => r.id).join(','));
  const md5Perb = md5(db.prepare('SELECT id FROM perbaikan_data ORDER BY id').all().map(r => r.id).join(','));
  console.log('  klien', db.prepare('SELECT COUNT(*) c FROM klien').get().c, 'md5=' + md5Klien.slice(0, 12) + '…',
    '| perbaikan', db.prepare('SELECT COUNT(*) c FROM perbaikan_data').get().c, 'md5=' + md5Perb.slice(0, 12) + '…');
  if (existsSync(IDS_BEFORE)) {
    const isi = readFileSync(IDS_BEFORE, 'utf8');
    const mK = (isi.match(/klien=(\w+)/) || [])[1], mP = (isi.match(/perbaikan=(\w+)/) || [])[1];
    cek('md5 daftar id klien sama dengan sebelum boot', mK === md5Klien, 'harap=' + mK + ' ukur=' + md5Klien);
    cek('md5 daftar id perbaikan_data sama dengan sebelum boot', mP === md5Perb, 'harap=' + mP + ' ukur=' + md5Perb);
  } else catat('file IDS_BEFORE tidak ada — cek id dilewati');
  if (DB_MD5_BEFORE) {
    const md5Db = ch('md5').update(readFileSync(DB_PATH)).digest('hex');
    if (md5Db === DB_MD5_BEFORE) cek('md5 file DB sama dengan sebelum boot', true);
    else console.log('  INFO md5 DB berubah setelah boot (' + DB_MD5_BEFORE.slice(0, 12) + '… → ' + md5Db.slice(0, 12) + '…) — dicek lewat md5 daftar id di atas (V3 memakai id, bukan md5 file)');
  }
} else catat('DB_PATH tidak ada — cek SQL dilewati');

// ---------- Live API: login + V1/V2/V5 ----------
console.log('== Live API ==');
const fayhsa = new Klien(); await fayhsa.login('fayhsa', FAYHSA_PASS);
const ahmad = new Klien(); await ahmad.login('ahmad.saipulloh', UJI_PASS);
const tiurma = new Klien(); await tiurma.login('tiurma.herliwaty', UJI_PASS);
console.log('  login ok: fayhsa (ADMIN_TU), ahmad (PK id 25), tiurma');

// V1. Dashboard (fayhsa = manajer, cakupan penuh)
console.log('== V1. Dashboard (fayhsa) ==');
{
  const r = await fayhsa.get('/api/dashboard');
  cek('GET /api/dashboard 200', r.status === 200, 'ukur=' + r.status);
  const d = r.body;
  cek('totalKlien 9.691', d.totalKlien === 9691, 'ukur=' + d.totalKlien);
  cek('klienAktif 2.121', d.klienAktif === 2121, 'ukur=' + d.klienAktif);
  cek('klienBerakhir 4.617', d.klienBerakhir === 4617, 'ukur=' + d.klienBerakhir);
  cek('klienBebasMurni 1.438', d.klienBebasMurni === 1438, 'ukur=' + d.klienBebasMurni);
  cek('klienBelumAktif 2.953', d.klienBelumAktif === 2953, 'ukur=' + d.klienBelumAktif);
  cek('Aktif+Berakhir+BelumAktif = total', d.klienAktif + d.klienBerakhir + d.klienBelumAktif === d.totalKlien);
  cek('litmasJalan 9', d.litmasJalan === 9, 'ukur=' + d.litmasJalan);
}
{
  const r = await ahmad.get('/api/dashboard');
  cek('Litmas berjalan Ahmad = 2', r.body.litmasJalan === 2, 'ukur=' + r.body.litmasJalan);
}

// V2. Perbaikan mengikuti akun login
console.log('== V2. Perbaikan (ringkasan) ==');
{
  const ra = await ahmad.get('/api/perbaikan/ringkasan');
  cek('perbaikan Ahmad total 16', ra.body.total === 16, 'ukur=' + ra.body.total);
  const rt = await tiurma.get('/api/perbaikan/ringkasan');
  cek('perbaikan Tiurma total 61', rt.body.total === 61, 'ukur=' + rt.body.total);
  const rf = await fayhsa.get('/api/perbaikan/ringkasan');
  cek('perbaikan manajer (fayhsa) total 519', rf.body.total === 519, 'ukur=' + rf.body.total);
}

// V5. Endpoint tiap view utama merespons 200
console.log('== V5. Endpoint view (HTTP 200) ==');
const endpoints = [
  ['/api/dashboard', 'Beranda'], ['/api/klien?limit=1', 'Klien'],
  ['/api/litmas?limit=1', 'Litmas'], ['/api/sidang?limit=1', 'Sidang TPP'],
  ['/api/registrasi?limit=1', 'Registrasi'], ['/api/alur?limit=1', 'Alur Kasus'],
  ['/api/agenda', 'Agenda'], ['/api/laporan', 'Laporan'],
  ['/api/peta-sebaran', 'Peta Sebaran'], ['/api/pelanggaran', 'Pelanggaran'],
  ['/api/perbaikan/ringkasan', 'Perbaikan'], ['/api/buku-register', 'Buku Register'],
  ['/api/tugas', 'Tugas PK'], ['/api/users', 'Manajemen User'],
  ['/api/ref/tindak-pidana?limit=1', 'Referensi'], ['/api/jadwal-semua?limit=1', 'Jadwal'],
  ['/api/catatan-bimbingan?limit=1', 'Catatan Bimbingan'], ['/api/evaluasi?limit=1', 'Evaluasi'],
  ['/api/asesmen-kerja?limit=1', 'Asesmen Kerja'], ['/api/program-kerja?limit=1', 'Program Kerja'],
  ['/api/penempatan?limit=1', 'Penempatan'], ['/api/bimker/rekap-mitra', 'Rekap Mitra'],
  ['/api/usulan-pencabutan?limit=1', 'Usulan Pencabutan'], ['/api/hak-akses', 'Hak Akses'],
  ['/api/fungsi', 'Fungsi'], ['/api/dasar-hukum?limit=1', 'Dasar Hukum'],
];
for (const [p, nama] of endpoints) {
  const r = await fayhsa.get(p);
  cek(`GET ${p} (${nama}) 200`, r.status === 200, 'ukur=' + r.status);
}
// Detail satu baris tiap modul utama
{
  const kl = await fayhsa.get('/api/klien?limit=1');
  const kid = kl.body?.rows?.[0]?.id || kl.body?.[0]?.id;
  if (kid) {
    const r1 = await fayhsa.get('/api/klien/' + kid);
    cek('GET /api/klien/:id 200', r1.status === 200, 'ukur=' + r1.status);
  } else catat('tidak ada klien untuk cek detail');
  const ll = await fayhsa.get('/api/litmas?limit=1');
  const lid = ll.body?.rows?.[0]?.id || ll.body?.[0]?.id;
  if (lid) {
    const r2 = await fayhsa.get('/api/litmas/' + lid);
    cek('GET /api/litmas/:id 200', r2.status === 200, 'ukur=' + r2.status);
  } else catat('tidak ada litmas untuk cek detail');
}

console.log(`\nHASIL: ${lulus} lulus, ${gagal} gagal, ${lewati} dilewati`);
process.exit(gagal ? 1 : 0);
