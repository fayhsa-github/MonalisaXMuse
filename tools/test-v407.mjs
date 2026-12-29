// v4.07 — tabel Tugas Saya rapi standar UI v4.05 (statis).
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.50'"));
cek('header tenggat pendek tidak terpotong',
  app.includes('<th class="col-tenggat">Tenggat</th>')
);
cek('pengantar satu baris', app.includes(
  'Tugas jangka pendek Anda. Pembimbingan di menu Klien Bimbingan.'));
cek('catatan bawah panjang dihapus',
  !app.includes('checklist rinci di tombol Detail'));
cek('deskripsi/catatan dobel keluar dari tabel',
  !app.includes('Catatan saya: ${esc(t.catatan_pk)}'));
cek('nama klien kiri navy', app.includes('nama-klien-v407')
  && css.includes('.nama-klien-v407{color:var(--navy'));
cek('satu tombol utama + Detail + menu titik tiga',
  app.includes('aksi-rapi-v407') && app.includes('menu-titik-v407')
  && app.includes('toggleMenuAksiV407'));
cek('aksi lain di menu: Perencanaan/Asesmen/Lihat Sprint',
  app.includes('tombolRencanaSprintHTML(t),')
  && app.includes('tombolAsesmenTugasV271(t),')
  && app.includes('sprintNomorTugasHTML(t),'));
cek('chip nomor sprint utuh wrap', css.includes('.chip-sprint-v407')
  && css.includes('word-break:break-word'));
cek('tanpa scroll horizontal desktop',
  css.includes('.tabel-rapi-v407{overflow-x:hidden}')
  && css.includes('table-layout:fixed'));
cek('kolom proporsi tetap', css.includes('.tugas-tabel .col-aksi{width:22%}'));
cek('HP kartu bertumpuk berlabel', css.includes('content:attr(data-label)')
  && app.includes('data-label="Tenggat"'));
cek('Monitoring pola sama', app.includes('monlit-tabel tabel-rapi-v407')
  && css.includes('table.monlit-tabel{table-layout:fixed}'));
cek('Klien Bimbingan pola sama', app.includes('tabel-rapi-v407'));
cek('menu bebas potongan wadah (fixed)', app.includes("menu.style.position = 'fixed'"));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
