// v5.16 — Sidang TPP selesai tutup pendaftaran sendiri
// (Fayhsa 31 Des 2026 15:53 WIB "ini kalo sidangnya dah
// selesai tutupnya gimana?"): buka manual operator dulu
// mengalahkan tutup otomatis + status Selesai, jadi jadwal
// 09.00 tetap "dibuka lagi" sesudah sidang selesai.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.16', app.includes("APP_VERSION = 'v5.16'"));

// Simulasi pendaftaranSidang server dengan stub status +
// jam sekarang (31 Des 2026 15:53, kasus Fayhsa).
const awal = server.indexOf('function pendaftaranSidang(s) {');
const akhir = server.indexOf('\nfunction sidangViewV166', awal);
const buat = new Function('statusSidangTurunan', 'sekarangLocal',
  server.slice(awal, akhir) + '\nreturn pendaftaranSidang;');
const daftar = (statusSidang) => buat(() => statusSidang,
  () => '2026-12-31 15:53');
const jadwal = { id: 1, tanggal: '2026-12-31', waktu: '09:00' };

// Kasus Fayhsa: dibuka lagi sebelum sidang, sidang selesai.
const selesai = daftar('Selesai')({ ...jadwal,
  pendaftaran_dibuka_manual: 1,
  pendaftaran_dibuka_lagi_pada: '2026-12-31 08:00:00' });
cek('sidang Selesai + dibuka manual: pendaftaran tutup',
  !selesai.terbuka && selesai.status === 'TUTUP_SELESAI',
  JSON.stringify(selesai));
cek('label menyebut sidang sudah selesai',
  selesai.label === 'Pendaftaran tutup — sidang sudah selesai',
  selesai.label);

// Dibuka lagi sebelum sidang, belum semua diputuskan,
// waktu sidang sudah lewat: tutup otomatis.
const lewat = daftar('Berlangsung')({ ...jadwal,
  pendaftaran_dibuka_manual: 1,
  pendaftaran_dibuka_lagi_pada: '2026-12-31 08:00:00' });
cek('dibuka sebelum sidang + waktu lewat: tutup otomatis',
  !lewat.terbuka && lewat.status === 'TUTUP_OTOMATIS',
  JSON.stringify(lewat));

// Dibuka lagi sesudah waktu sidang = susulan disengaja
// operator: tetap terbuka selama belum selesai.
const susulan = daftar('Berlangsung')({ ...jadwal,
  pendaftaran_dibuka_manual: 1,
  pendaftaran_dibuka_lagi_pada: '2026-12-31 10:00:00' });
cek('dibuka sesudah waktu sidang: tetap terbuka (susulan)',
  susulan.terbuka && susulan.status === 'DIBUKA_LAGI',
  JSON.stringify(susulan));

// Susulan pun tutup begitu sidang selesai.
const susulanSelesai = daftar('Selesai')({ ...jadwal,
  pendaftaran_dibuka_manual: 1,
  pendaftaran_dibuka_lagi_pada: '2026-12-31 10:00:00' });
cek('susulan + sidang Selesai: tutup',
  !susulanSelesai.terbuka
    && susulanSelesai.status === 'TUTUP_SELESAI',
  JSON.stringify(susulanSelesai));

// Jadwal besok dibuka lagi: terbuka.
const besok = daftar('Terjadwal')({ id: 2,
  tanggal: '2027-01-04', waktu: '09:00',
  pendaftaran_dibuka_manual: 1,
  pendaftaran_dibuka_lagi_pada: '2026-12-31 15:00:00' });
cek('jadwal mendatang dibuka lagi: terbuka', besok.terbuka,
  JSON.stringify(besok));

// Tanpa buka manual: tutup otomatis + tutup manual utuh.
const otomatis = daftar('Terjadwal')(jadwal);
cek('tanpa buka manual waktu lewat: tutup otomatis',
  !otomatis.terbuka && otomatis.status === 'TUTUP_OTOMATIS',
  JSON.stringify(otomatis));
const manual = daftar('Terjadwal')({ id: 3,
  tanggal: '2027-01-04', waktu: '09:00',
  pendaftaran_ditutup_pada: '2026-12-31 15:00:00' });
cek('tutup manual operator utuh',
  !manual.terbuka && manual.status === 'TUTUP_MANUAL',
  JSON.stringify(manual));
const terbuka = daftar('Terjadwal')({ id: 4,
  tanggal: '2027-01-04', waktu: '09:00' });
cek('jadwal mendatang biasa: pendaftaran terbuka',
  terbuka.terbuka && terbuka.status === 'TERBUKA',
  JSON.stringify(terbuka));

// Satu sumber: pendaftaran web/mobile/alur membaca fungsi
// yang sama; buka lagi ditolak server bila Selesai.
cek('endpoint buka menolak sidang Selesai (tetap)',
  server.includes("statusSidangTurunan(s) === 'Selesai'")
    && server.includes('pendaftaran tidak bisa dibuka lagi'));
cek('tombol Buka Lagi hilang bila Selesai (detail + antrean)',
  app.includes("!s.pendaftaran_terbuka && s.status !== 'Selesai'")
    && app.includes("!j.pendaftaran_terbuka && j.status !== 'Selesai'"));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
