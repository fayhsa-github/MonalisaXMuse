// v4.53 — Paket 5 audit UI/UX: hint satu kalimat +
// istilah tombol satu pola. Login/A4 tidak disentuh.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const standar = readFileSync('docs/standar-ui-monalisa.md', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.53', app.includes("APP_VERSION = 'v4.86'"));

// Hint: tidak ada lagi hint dua kalimat (singkatan
// mis./jo./cth. dan alamat IP bukan akhir kalimat).
const barisHint = app.split('\n')
  .filter(l => l.includes('class="hint'));
cek('hint terinventarisasi >=175', barisHint.length >= 175,
  String(barisHint.length));
const multi = [];
for (const l of barisHint) {
  const m = l.match(/class="hint[^"]*"[^>]*>(.*?)<\/p>/);
  if (!m) continue;
  let txt = m[1].replace(/\$\{[^}]*\}/g, '…')
    .replace(/<[^>]+>/g, '')
    .replace(/\b(mis|jo|cth|No|Dr|hal)\.\s/g, '$1 ')
    .replace(/\d+\.\d+(\.\d+)*/g, '0');
  const bagian = txt.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/)
    .filter(x => x.trim());
  if (bagian.length >= 2) multi.push(txt.slice(0, 80));
}
cek('tidak ada hint dua kalimat', multi.length === 0,
  multi.join(' | '));
// Makna wajib/peringatan tidak hilang saat dipadatkan.
for (const frag of [
  'Pasal pertama adalah pasal utama',
  'Tenggat Litmas historis <b>tidak dihitung ulang</b>',
  'wajib memastikan alasan ketidakpatuhan',
  'tenggat <b>7 hari kerja</b> menuju Sidang TPP',
  'masuk Data Belum Lengkap Bagian Registrasi',
  'Nomor surat keluar dicatat operator umum',
  'jaga cadangan data seperti kata sandi',
  'Satu klien satu nomor register',
  'Catatan khusus bila perlu ditulis PK sendiri di Tugas Saya',
  'registrasi pembimbingan dulu berdasarkan SK reintegrasi/penetapan hakim',
  'jangan membuat jadwal manual dobel',
  'tidak ditimpa tanpa klik',
]) cek('makna hint utuh: ' + frag.slice(0, 36), app.includes(frag));

// Istilah tombol satu pola.
for (const hilang of [
  'Reset pencarian', 'reset pencarian', '>Simpan perubahan</button>',
  '>🖨 Cetak PDF</button>', '>Hapus foto</button>', "'Unggah foto'",
  "'Ganti foto'", '>Simpan caption</button>', '>Reset password</button>',
  '🗑 Hapus', '💾 Simpan', '>+ Tambah pasal</button>',
  '>+ Tambah layanan lain</button>', 'hapus filter',
]) cek('istilah lama hilang: ' + hilang, !app.includes(hilang));
for (const ada of [
  '>Reset filter</button>',
  "getElementById('progEditForm').requestSubmit()\">Simpan Perubahan</button>",
  "getElementById('penEditForm').requestSubmit()\">Simpan Perubahan</button>",
  "getElementById('pelEditForm').requestSubmit()\">Simpan Perubahan</button>",
  "getElementById('usStatusForm').requestSubmit()\">Simpan Perubahan</button>",
  "getElementById('trLengkapForm').requestSubmit()\">Simpan Perubahan</button>",
  "${u ? 'Simpan Perubahan' : 'Simpan User'}",
  "${row ? 'Simpan Perubahan' : 'Simpan'}",
  '>Simpan Catatan</button>', '>Simpan Caption</button>',
  'openPendampinganDetail(${r.id})">Detail</button>',
  "show('registrasi', ${r.id})\">Detail</button>",
  '>Lihat Surat Perintah</button>', '>⬇ Unduh PDF</button>',
  "getElementById('monForm').requestSubmit()\">Simpan Monitoring</button>",
  '>+ Tambah Pasal</button>', '>+ Tambah Layanan Lain</button>',
  '>+ Tambah Pemanggilan</button>', '>Hapus Foto</button>',
  '>Reset Password</button>',
]) cek('istilah baru ada: ' + ada.slice(0, 40), app.includes(ada));
cek('form monitoring Batal bukan Tutup',
  app.includes('closeModal()">Batal</button><button class="primary" '
    + 'onclick="document.getElementById(\'monForm\')'));
cek('checklist pencabutan Batal bukan Tutup',
  app.includes('closeModal()">Batal</button><button class="primary" '
    + 'onclick="simpanDokumenChecklist'));
// Login tidak disentuh paket ini.
cek('login auth-v8 + Simpan Password Baru utuh',
  app.includes('auth-v8') && app.includes('Simpan Password Baru'));
cek('standar UI + AGENTS mencatat v4.53',
  standar.includes('Istilah tombol satu pola (v4.53)')
  && agents.includes('Hint satu kalimat + istilah tombol satu')
  && agents.includes('(v4.53, Paket 5 audit UI/UX)'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
