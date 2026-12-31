// v5.28 — Surat Perintah depan dashboard hilang
// (Fayhsa 31 Des 2026 17:14 WIB): kartu pintu
// "Surat Perintah Saya" di Beranda Mobile dihilangkan;
// Surat Perintah tetap dilihat dari Detail Tugas (v5.27).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.28', app.includes("APP_VERSION = 'v5.32'"));
// Bagian Beranda tambahan tanpa kartu Surat Perintah.
const beranda = mobile.slice(
  mobile.indexOf('function BagianBerandaTambahan'),
  mobile.indexOf('// ---------- Daftar Surat Perintah'));
cek('kartu pintu Surat Perintah Saya hilang dari Beranda',
  beranda.length > 0
  && !beranda.includes('Surat Perintah Saya')
  && !beranda.includes('Nomor dan Surat Perintah Anda di sistem')
  && !beranda.includes('onBukaSurat'));
cek('prop onBukaSurat tidak lagi dikirim ke Beranda',
  !mobile.includes('onBukaSurat'));
cek('kartu Sidang TPP + Monitoring tetap di Beranda',
  beranda.includes('onPress={onBukaTpp}')
  && beranda.includes('>Sidang TPP<')
  && beranda.includes('onPress={onBukaMonlit}')
  && beranda.includes('Monitoring Progres Litmas'));
cek('Wajib Lapor + Pengakhiran H-7 tetap di Beranda',
  beranda.includes('>Wajib Lapor<')
  && beranda.includes('Pengakhiran H-7'));
// Surat Perintah tetap bisa dilihat dari Detail Tugas (v5.27 utuh).
cek('Detail Tugas tetap Lihat Surat Perintah (v5.27)',
  mobile.includes('sprintTerbitV527.map((sp) => (')
  && mobile.includes("'Lihat Surat Perintah'")
  && mobile.includes('lihatPdfSprintV527(sp)'));
cek('layar daftar Surat Perintah tetap ada di kode',
  mobile.includes('function DaftarSuratPerintah'));
cek('penanda bundle mobile diperbarui',
  mobile.includes('Bundle 31 Des 2026 · Nomor sprint per keperluan'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
