// v4.10 — kartu HP Tugas Saya penuh + kontras gelap
// (screenshot Fayhsa 29 Des 2026 09:35 WIB).
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (n, ok) => { ok ? lulus++ : gagal++; console.log((ok ? '✓ ' : '✗ ') + n); };
cek('APP_VERSION v4.43', app.includes("APP_VERSION = 'v4.43'"));
cek('nama klien token ink kontras gelap/terang',
  css.includes('.nama-klien-v407{color:var(--ink)}'));
cek('kartu HP grid dua kolom penuh lebar',
  css.includes('grid-template-columns:1fr 1fr')
  && css.includes('box-sizing:border-box;padding:14px 16px'));
cek('lebar kolom desktop tidak ikut kartu HP',
  css.includes('table-layout:auto')
  && css.includes('.tugas-tabel colgroup'));
cek('klien/litmas/aksi selebar kartu, tenggat-status berdampingan',
  css.includes('.tugas-tabel .col-klien,.tugas-tabel .col-litmas,.tugas-tabel .col-aksi{grid-column:1/-1'));
cek('tombol Aksi pill utuh tidak wrap',
  css.includes('.fan-tombol-v408{white-space:nowrap;min-width:max-content}'));
cek('label HP dari data-label, tanpa label kosong',
  css.includes('content:attr(data-label)')
  && css.includes('td:not([data-label])::before{content:none}'));
cek('Klien Bimbingan berlabel HP',
  app.includes('data-label="Wajib Lapor Berikut"')
  && app.includes('data-label="Akhir Bimbingan"'));
cek('kipas tetap ada', css.includes('.fan-item-v408') && app.includes('fan-tombol-v408'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
