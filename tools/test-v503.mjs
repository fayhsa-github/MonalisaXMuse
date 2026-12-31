// v5.03 — Mobile Daftar Sidang TPP: Litmas sudah peserta
// tidak ditawari daftar lagi (Fayhsa 31 Des 2026 14:44 WIB).
// Sebelumnya tombol Daftar tetap muncul karena anev Layak,
// PK mengisi form lalu ditolak dobel di akhir.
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
cek('APP_VERSION v5.07', app.includes("APP_VERSION = 'v5.07'"));
cek('server anev: sudah_sidang_tpp + boleh_daftar_tpp',
  server.includes('sudah_sidang_tpp: !!sudahSidang')
  && server.includes('boleh_daftar_tpp: !!(layak && !sudahSidang)'));
cek('server GET sidang-tpp tugas: sudah_peserta + pendaftaran_tugas',
  server.includes('pendaftaranTugasV503 = pesertaLitmasMobileV503(lit)')
  && server.includes('sudah_peserta: !!pendaftaranTugasV503'));
cek('server POST daftar sudah peserta 409 berkode, bukan dobel',
  server.includes("kode: 'SUDAH_PESERTA_TPP'")
  && server.includes('pesertaAdaV503'));
cek('mobile tombol Daftar mengikuti boleh_daftar_tpp server',
  mobile.includes('anevTampil.boleh_daftar_tpp')
  && mobile.includes('sudah diajukan'));
const a = mobile.indexOf('Form Daftar Sidang TPP');
const b = mobile.indexOf('// ---------- Layar Sidang TPP:', a);
const layar = mobile.slice(a, b);
cek('mobile form: sudah peserta tampil status, tanpa form daftar',
  layar.includes('sudahPeserta ? (')
  && layar.includes('sudah terdaftar sebagai peserta Sidang TPP')
  && layar.includes('Tidak perlu didaftarkan lagi.'));
cek('mobile kirim ditolak dobel beralih ke status, bukan Coba Lagi',
  layar.includes('sudah jadi peserta Sidang TPP')
  && layar.includes('await muat()'));
cek('penanda bundle TPP sudah peserta',
  mobile.includes('Bundle 31 Des 2026 · TPP sudah peserta'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
