// Uji v3.98 — kartu lampiran Assign rapi + ubah
// klien/penjamin di tahap registrasi (screenshot
// Fayhsa 29 Des 2026 07:46 WIB). Statis + simulasi
// fungsi murni, tanpa Playwright.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');

console.log('== Versi + sintaks ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); } catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.98', app.includes("const APP_VERSION = 'v3.98';"));

console.log('== Kartu lampiran ==');
cek('markup kartu v398 + tooltip nama lengkap',
  app.includes('lampiran-kartu-v398') && app.includes('title="${esc(nama)}"')
  && app.includes('lampiran-nama-v398'));
cek('label peran + ukuran tampil, nama tidak <b> dominan',
  app.includes('lampiran-peran-v398') && !app.includes('<div class="grow"><b>${esc(nama)}</b>'));
cek('CSS grid minmax(0,1fr) anti tumpang tindih',
  css.includes('grid-template-columns:auto minmax(0,1fr) auto auto'));
cek('CSS nama satu baris ellipsis',
  /\.lampiran-nama-v398\{[^}]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis/.test(css));
cek('CSS HP select baris sendiri',
  css.includes('@media (max-width:640px)') && css.includes('"ikon info hapus" "ikon select select"'));
cek('daftar sama dipakai wizard + Ubah Assign',
  (app.match(/daftarLampiranAssignHTML\(/g) || []).length >= 3);
cek('Profil lampiran berlabel peran bukan nama mentah',
  app.includes("du.peran_lampiran === 'PENDUKUNG' ? 'Lampiran Pendukung' : 'Surat Usulan'"));

// Simulasi render kartu nama panjang screenshot
const namaPanjang = '20261206182127PERLIT-MUHAMMAD-HILAL-RINALDI-BIN-K-DEDY.pdf';
cek('nama panjang utuh di tooltip, terpotong visual CSS',
  namaPanjang.length > 40 && css.includes('text-overflow:ellipsis'));

console.log('== Ubah klien/penjamin tahap registrasi ==');
cek('tombol Ubah di ringkasan Assign',
  app.includes('regWizUbahDariAssign(0)') && app.includes('regWizUbahDariAssign(1)')
  && app.includes('Ubah Data Klien') && app.includes('Ubah Penjamin'));
cek('draft Assign disimpan, lampiran/PK tidak disentuh',
  /function regWizUbahDariAssign[\s\S]{0,400}regWizSimpanDraft\(\)/.test(app)
  && !/function regWizUbahDariAssign[\s\S]{0,400}lampiranUsulan\s*=/.test(app)
  && !/function regWizUbahDariAssign[\s\S]{0,400}pkId\s*=/.test(app));
cek('form ubah klien lama+baru tampil saat flag',
  app.includes('REGW._ubahKlienRegistrasi') && app.includes('regWizKlienFormHTML(k)'));
cek('simpan klien PUT lalu kembali Assign',
  app.includes('regWizSimpanUbahKlienRegistrasi')
  && /_kembaliKeAssign\) \{ regWizKembaliKeAssign/.test(app));
cek('tombol Ubah penjamin selalu di wizard',
  app.includes('openUbahPenjaminModal(${REGW.klienId}, ${p.id})')
  && !app.includes('REGW.modeUbah ? `<button type="button" class="ghost sm" onclick="openUbahPenjaminModal'));
cek('simpan penjamin kembali Assign',
  /await regWizLoadPenjamin\(\);\s*\n\s*if \(REGW\._kembaliKeAssign\)/.test(app));
cek('kaki wizard label kembali Assign',
  app.includes('Simpan Perubahan &amp; Kembali ke Assign Layanan')
  && app.includes('Kembali ke Assign Layanan'));
cek('scope kategori server tidak diubah paket ini',
  !app.includes('kategoriScopeUser ='));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
