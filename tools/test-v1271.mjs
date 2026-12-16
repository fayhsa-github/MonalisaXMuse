// Uji v1.27.1 — cetak hanya tabel/dokumen (rancangan-v1271.md).
// Jalankan dari root salinan uji:
//   node tools/test-v1271.mjs
// Opsional cek server (server salinan uji harus jalan):
//   BASE=http://localhost:3211 FAYHSA_PASS=... node tools/test-v1271.mjs
// Env: DB_PATH (default data/monalisa.db) — hanya dibaca (read-only).
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: verifikasi cetak bersifat statis (CSS/HTML hasil render);
// Chromium VM tidak bisa headless — cek visual PDF perlu manusia.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const BASE = process.env.BASE || '';
const DB_PATH = process.env.DB_PATH || 'data/monalisa.db';
let lulus = 0, gagal = 0, lewati = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function catat(nama, info = '') { lewati++; console.log(`  SKIP ${nama} ${info}`); }
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }

const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const srv = readFileSync('server.js', 'utf8');

console.log('== Sintaks ==');
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check server.js', nodeCheck('server.js'));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Inventaris tombol cetak tercakup ==');
cek('window.print hanya 1x (di helper)', (app.match(/window\.print\(\)/g) || []).length === 1,
  `ditemukan ${(app.match(/window\.print\(\)/g) || []).length}`);
cek('helper cetakDokumenHTML ada', app.includes('function cetakDokumenHTML(html, judul)'));
cek('helper cetakDariElemen ada', app.includes('function cetakDariElemen(id, judul)'));
cek('Profil 360 -> cetakLaporanKlien', app.includes('onclick="cetakLaporanKlien()"'));
cek('Litmas -> cetakDariElemen litmasPrint', app.includes("cetakDariElemen('litmasPrint'"));
cek('Laporan -> cetakDariElemen lapPrint', app.includes("cetakDariElemen('lapPrint'"));
cek('Buku Register -> cetakDariElemen bukuPrint', app.includes("cetakDariElemen('bukuPrint'"));
cek('cetak Surat Pernyataan Kesanggupan dihapus (v1.75)', !app.includes('cetakPernyataan') && !app.includes('Cetak Surat Pernyataan') && !app.includes('pernyataanPrint'));
cek('cetakV16 -> cetakDokumenHTML', app.includes('cetakDokumenHTML(el.innerHTML, judul)'));
const fungsiV16 = ['cetakSuratPermohonanIzin','cetakSuratIzin','cetakLaporanPengawasanILN',
  'cetakLaporanPengawasan','cetakPemanggilan','cetakUsulanPencabutan',
  'cetakLaporanRingkasEvaluasi','cetakSuratPenghentian','cetakKartuPembimbingan',
  'cetakBAP','cetakHomeVisit','cetakCatatanBimbingan'];
for (const f of fungsiV16) cek(`fungsi ${f} ada`, app.includes(`function ${f}(`));
cek('programLabel ter-escape di dokumen cetak (>=5 titik)', (app.match(/esc\(programLabel\(/g) || []).length >= 5,
  `=${(app.match(/esc\(programLabel\(/g) || []).length}`);
cek('timer cetak dibersihkan (clearTimeout)', app.includes('clearTimeout(timerBersih)'));
cek('tombol Cetak Surat Tugas tetap endpoint server', app.includes("/api/surat-tugas/${st.id}/cetak"));

console.log('== CSS cetak ==');
cek('@page A4 + margin', /@page\{size:A4;margin:14mm 12mm\}/.test(css));
cek('mode dokumen menyembunyikan aplikasi', css.includes('body.print-doc-mode>*:not(#printRoot){display:none!important}'));
cek('#printRoot tampil saat print mode dokumen', css.includes('body.print-doc-mode #printRoot{display:block!important}'));
cek('#printRoot sembunyi di layar', css.includes('#printRoot{display:none}'));
cek('thead berulang', css.includes('thead{display:table-header-group}'));
cek('baris tidak terpotong', css.includes('tr{break-inside:avoid;page-break-inside:avoid}'));
cek('kontrol aplikasi sembunyi saat print', css.includes('button,input,select,textarea{display:none!important}'));
cek('sidebar/topbar/footer/toolbar/pager sembunyi', /\.sidebar,\.topbar,\.app-foot,[^{]*\.toolbar,[^{]*\.pager/.test(css));
cek('blok print-only tidak duplikat', css.includes('.print-only{display:none!important}'));
cek('gaya dokumen navy/emas/hairline', css.includes('#0B1F3A') && css.includes('#C9A227') && css.includes('#E3E8EE'));

console.log('== Tidak ada detail internal di hasil cetak (AGENTS butir 7) ==');
cek('tidak ada "Dicetak dari MONALISA v…" di app.js', !/Dicetak dari MONALISA v\d/.test(app));
cek('tidak ada "Dicetak dari MONALISA v…" di server.js', !/Dicetak dari MONALISA v\d/.test(srv));
cek('tidak ada path API di dokumen pernyataan', !app.includes('disimpan via PUT'));
cek('tidak ada versi di teks layar Laporan', !app.includes('Acuan hukum MONALISA v'));
cek('surat tugas server: @page A4', srv.includes('@page{size:A4;margin:14mm 12mm}'));
cek('surat tugas server: tombol sembunyi saat print', srv.includes('.noprint{display:none!important}'));

console.log('== Butir kedua: tombol tolak hanya Registrasi ==');
cek('checklistSectionHTML memakai canReg 4 peran', app.includes("const canReg = can(['KASUBSI_REGISTRASI', 'KEPALA', 'KASI', 'ADMIN_TU']);"));
cek('dropdown checklist hanya bila canReg', app.includes('${canReg ? `<td><select'));
cek('alasan + tombol tolak hanya bila canReg', app.includes('${canReg ? `<div style="margin-top:12px"><label>Alasan penolakan'));
cek('gerbang API penolakan utuh di server', srv.includes("requireMatrix('klien', 'buat', 'KASUBSI_REGISTRASI', 'KEPALA', 'KASI', 'ADMIN_TU')"));

console.log('== Database uji (read-only) ==');
if (existsSync(DB_PATH)) {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  const n = (q) => db.prepare(q).get().n;
  cek('klien 9.691 (DB terintegrasi)', n('SELECT COUNT(*) n FROM klien') === 9691, `=${n('SELECT COUNT(*) n FROM klien')}`);
  cek('litmas 10.865', n('SELECT COUNT(*) n FROM litmas') === 10865, `=${n('SELECT COUNT(*) n FROM litmas')}`);
  cek('users 90', n('SELECT COUNT(*) n FROM users') === 90, `=${n('SELECT COUNT(*) n FROM users')}`);
  db.close();
} else catat('DB uji tidak ditemukan', DB_PATH);

console.log('== Server (opsional) ==');
if (BASE) {
  const r = await fetch(BASE + '/');
  cek('GET / 200', r.ok, `=${r.status}`);
  const pass = process.env.FAYHSA_PASS || '';
  if (pass) {
    const lr = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: process.env.UJI_USER || 'admin', password: pass }) });
    cek('login user uji (salinan uji)', lr.ok, `=${lr.status}`);
    if (lr.ok) {
      const cookie = (lr.headers.get('set-cookie') || '').split(';')[0];
      const dr = await fetch(BASE + '/api/dashboard', { headers: { Cookie: cookie } });
      const d = await dr.json().catch(() => ({}));
      cek('GET /api/dashboard 200', dr.ok, `=${dr.status}`);
      const total = d.totalKlien ?? d.total ?? d.klienTotal;
      console.log('  dashboard:', JSON.stringify(d).slice(0, 400));
      if (total !== undefined) cek('total klien dashboard 9.691', Number(total) === 9691, `=${total}`);
      else catat('field total dashboard tidak dikenal — lihat keluaran di atas');
    }
  } else catat('FAYHSA_PASS kosong — cek dashboard dilewati');
  const pkPass = process.env.PK_PASS || '';
  if (pkPass) {
    const pl = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: process.env.PK_USER || 'fayhsa', password: pkPass }) });
    cek('login PK (salinan uji)', pl.ok, `=${pl.status}`);
    if (pl.ok) {
      const pc = (pl.headers.get('set-cookie') || '').split(';')[0];
      // id tak ada: probe gerbang tanpa mutasi data (403 = gerbang bekerja,
      // 404 = gerbang lolos — itu kegagalan uji ini).
      const pr = await fetch(BASE + '/api/klien/999999999/penolakan', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: pc }, body: JSON.stringify({ alasan: 'uji gerbang' }) });
      cek('POST penolakan sebagai PK tetap 403', pr.status === 403, `=${pr.status}`);
    }
  } else catat('PK_PASS kosong — probe gerbang penolakan dilewati');
} else catat('BASE kosong — cek server dilewati');

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal, ${lewati} dilewati`);
process.exit(gagal ? 1 : 0);
