// v4.37 — upload dokumen usulan tidak mandatory.
// Kata Fayhsa 29 Des 2026 17:36 WIB: input disesuaikan
// tahapan, jenis layanan/usulan dipilih dulu, isian
// berikutnya menyesuaikan jenis itu. Lampiran opsional
// menyusul; field wajib per jenis + gerbang anev/TPP tetap.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.79'"));
// Server: tanpa lampiran tidak ditolak
cek('server tidak menolak assign tanpa dokumen usulan',
  !server.includes("if (!dokUsulanId) throw"));
cek('validasi lampiran hanya bila dilampirkan',
  server.includes('if (dokUsulanLampiran.length) {'));
cek('pendukung saja boleh (opsional)',
  server.includes('lampiran opsional: pendukung saja boleh'));
cek('ubah assign pindah kelompok tanpa lampiran boleh',
  server.includes('pindah kelompok tanpa lampiran baru boleh')
  && !server.includes('pindahKelompok && !cocok.length'));
// Field wajib per jenis tetap
cek('Litmas tetap wajib pemohon server',
  server.includes("...(isLitmas ? [['pemohon', 'Pemohon']] : [])"));
cek('Pembimbingan/Pengawasan tetap wajib ekspirasi',
  server.includes("['tgl_akhir_kunci', 'Tanggal akhir / ekspirasi']"));
cek('gerbang anev Layak tetap ada',
  server.includes("hasil === 'LAYAK_SIDANG'"));
// UI: tahapan jenis dulu, isian mengikuti jenis
const step3 = app.slice(app.indexOf('function regWizStep3HTML'),
  app.indexOf('// ---------- v3.03'));
cek('wizard: tahap & jenis sebelum lampiran',
  step3.indexOf('1. Tahap &amp; jenis layanan')
    < step3.indexOf('regWizLampiranPertamaHTML(jenis)'));
cek('isian tampil karena jenis terpilih, bukan lampiran',
  step3.includes('const adaJenis = !!jenis')
  && !step3.includes('adaLampiran'));
cek('notice pilih jenis dulu, lampiran opsional menyusul',
  step3.includes('Pilih tahap dan jenis layanan dulu')
  && step3.includes('opsional dan bisa menyusul'));
cek('label lampiran opsional tanpa tanda wajib',
  app.includes('Lampiran dokumen usulan (opsional — bisa menyusul)'));
cek('tidak ada unggah lampiran dulu; gerbang TPP tetap',
  !app.includes('Unggah lampiran dulu')
  && app.includes('wajib lengkap sebelum Sidang TPP'));
cek('submit wizard tanpa utama tetap jalan',
  app.includes('tanpa lampiran tetap bisa simpan (opsional)'));
cek('ubah assign lampiran opsional',
  app.includes('Lampiran dokumen usulan (opsional, bisa menyusul)'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
