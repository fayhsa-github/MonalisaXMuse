// v5.00 — TPP dropdown + Kriminogenik sesudah RRI
// (Fayhsa 31 Des 2026 14:12 WIB).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.00', app.includes("APP_VERSION = 'v5.00'"));
const a = mobile.indexOf('Form Daftar Sidang TPP');
const layar = mobile.slice(a, mobile.indexOf('// ---------- Layar Sidang TPP:', a));
cek('Mobile pilihan dropdown RRI/Kriminogenik/ISPN/residivisme',
  layar.includes("nilai_rri: ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi']")
  && layar.includes("kriminogenik: ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi']")
  && layar.includes("skor_ispn: ['Minimum', 'Medium', 'Maksimum', 'Super Maksimum']")
  && layar.includes("residivisme: ['Ya', 'Tidak']"));
cek('Mobile dropdown jenis kelamin/kategori/jenis usulan/kelengkapan',
  layar.includes("jenis_kelamin_klien: ['Laki-laki', 'Perempuan']")
  && layar.includes("kategori: ['Dewasa', 'Anak']")
  && layar.includes("['Lengkap', 'Belum Lengkap']"));
cek('Mobile field Risiko bebas bawah dihapus',
  !layar.includes("['Risiko',") && !layar.includes('setRisiko'));
cek('Mobile Kriminogenik urut sesudah RRI',
  layar.includes("URUT_RISIKO_TPP = ['nilai_rri', 'kriminogenik', 'skor_ispn']"));
cek('Mobile tingkat risiko dari RRI manual',
  layar.includes("isianManual.nilai_rri"));
cek('penanda bundle dropdown kriminogenik',
  mobile.includes('Bundle 31 Des 2026 · TPP dropdown kriminogenik'));
cek('web dropdown + label Hasil Risiko (RRI) + urut risiko',
  app.includes('PILIHAN_TPP_V500')
  && app.includes("nilai_rri: 'Hasil Risiko (RRI)'")
  && app.includes("URUT_RISIKO_V500 = ['nilai_rri', 'kriminogenik', 'skor_ispn']"));
cek('server tingkat risiko fallback dari nilai_rri',
  server.includes('risikoDariRri'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
