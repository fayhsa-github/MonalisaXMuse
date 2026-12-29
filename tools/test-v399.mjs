// Uji v3.99 — hapus teks "Tidak cap sidik jari
// (sesuai standar)." (Fayhsa 29 Des 2026 07:49 WIB).
// Info sidik jari/foto hanya tampil bila wajib.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');

console.log('== Versi + sintaks ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); } catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.99', app.includes("const APP_VERSION = 'v3.99';"));

console.log('== Teks dihapus, info hanya bila wajib ==');
cek('teks "Tidak cap sidik jari" tidak ada di app.js',
  !app.includes('Tidak cap sidik jari'));
cek('teks sejenis tidak ada di server.js',
  !server.includes('Tidak cap sidik jari') && !server.includes('sesuai standar'));
cek('info wajib tetap tampil',
  app.includes("info.textContent = wajib ? 'WAJIB sidik jari & foto.' : '';"));
cek('elemen info disembunyikan bila tidak wajib',
  app.includes("info.classList.toggle('hidden', !wajib)"));
cek('penentu wajib tidak berubah (putusan/SK PB/pelimpahan)',
  app.includes("const wajib = ['PUTUSAN_HAKIM', 'SK_PB', 'PELIMPAHAN'].includes(REGW.jenisPenyerahan);"));


console.log('== Lampiran terunggah diakui validasi simpan ==');
// Reproduksi screenshot Fayhsa 08:05: 2 berkas di daftar,
// input file ter-render ulang kosong berbingkai merah.
const mNilai = app.match(/function nilaiKontrol\(kontrol\) \{[\s\S]*?\n\}/);
cek('fungsi nilaiKontrol ditemukan', !!mNilai);
if (mNilai) {
  const buat = new Function('REGW','UBAH_ASSIGN','CSS', mNilai[0] + '; return nilaiKontrol;');
  const inputKosong = { id:'wDokumenUsulan', type:'file', files: [] };
  const regw2 = { lampiranUsulan:[{peran:'UTAMA',file:{name:'surat.pdf'}},{peran:'PENDUKUNG',file:{name:'ps.pdf'}}] };
  cek('2 lampiran terdaftar + input kosong = berkas (simpan lolos validasi wajib)',
    buat(regw2,null,{escape:s=>s})(inputKosong) === 'berkas');
  cek('tanpa lampiran + input kosong = kosong (gerbang tetap)',
    buat({lampiranUsulan:[]},null,{escape:s=>s})(inputKosong) === '');
  cek('pendukung saja tidak memenuhi',
    buat({lampiranUsulan:[{peran:'PENDUKUNG'}]},null,{escape:s=>s})(inputKosong) === '');
  cek('Ubah Assign lampiran utama diakui',
    buat(null,{lampiran:[{peran:'UTAMA'}]},{escape:s=>s})({id:'uAssignDokumenUsulan',type:'file',files:[]}) === 'berkas');
}
cek('pesan sebab kelompok salah menyebut dua kelompok',
  app.includes('Lampiran sudah terunggah, tapi surat utamanya terbaca'));
cek('gerbang utama tetap di regWizAssignLayanan',
  app.includes("const utamaItem = lampiranItems.find(x => x.peran === 'UTAMA');"));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
