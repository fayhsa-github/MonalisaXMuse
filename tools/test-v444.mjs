// v4.44 — tabel Registrasi rapi + kartu statistik
// mengikuti isi registrasi (Fayhsa 29 Des 2026
// 20:24–20:26 WIB). Data karangan, tanpa nama
// screenshot.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.61'"));

// Meta kartu dari baris dasar yang sama dengan tabel.
const lib = createRequire(import.meta.url)('../lib/registrasi-filter-v439.js');
const rows = [
  { tahap: 'SELESAI', klien_kategori: 'Dewasa', penjamin_status: 'ADA', pk_id: 1, layanan_jenis: 'Litmas' },
  { tahap: 'SELESAI', klien_kategori: 'Anak', penjamin_status: 'BELUM', pk_id: null, layanan_jenis: 'Litmas' },
  { tahap: 'DIBATALKAN', klien_kategori: 'Dewasa', penjamin_status: 'DILEWATI', pk_id: null, layanan_jenis: 'Belum assign' },
  { tahap: 'PENJAMIN', klien_kategori: 'Anak', penjamin_status: 'BELUM', pk_id: null, layanan_jenis: 'Pendampingan' },
  { tahap: 'VERIFIKASI_DOKUMEN', klien_kategori: null, penjamin_status: 'BELUM', pk_id: 2, layanan_jenis: 'Belum assign' },
];
const meta = lib.opsiFilterRegistrasiV439(rows);
cek('meta total + status sesuai isi',
  meta.total === 5 && meta.status.SELESAI === 2
  && meta.status.DIBATALKAN === 1 && meta.status.BERJALAN === 2
  && meta.status.DITOLAK === 0);
cek('meta kategori sesuai isi',
  meta.kategori.Dewasa === 2 && meta.kategori.Anak === 2
  && meta.kategori.TANPA === 1);
cek('meta belum PK hanya berjalan tanpa PK',
  meta.belum_pk === 1);
cek('meta penjamin sesuai isi',
  meta.penjamin.ADA === 1 && meta.penjamin.BELUM === 3
  && meta.penjamin.DILEWATI === 1);
cek('VERIFIKASI lama masuk Diterima',
  meta.counts.DITERIMA === 1 && meta.counts.PENJAMIN === 1);

// Kartu UI: dinamis, hanya kelompok yang ada.
cek('kartu statistik dinamis v444',
  app.includes('function regKartuStatistikV444(meta)')
  && app.includes('${regKartuStatistikV444(meta)}'));
cek('kartu status hanya bila ada isinya',
  app.includes("if (st[k]) kartu.push"));
cek('kartu kategori + belum PK hanya bila ada',
  app.includes('if (kat[k]) kartu.push')
  && app.includes('if (m.belum_pk) kartu.push'));
cek('chip tahap berjalan hanya tahap berisi',
  app.includes('Tahap berjalan:') && app.includes('.filter(t => counts[t])'));
cek('klik kartu menyaring + klik lagi melepas',
  app.includes('function regKartuFilterV444(kunci, nilai)')
  && app.includes("REGF[kunci] === nilai ? '' : nilai"));
cek('keterangan kartu menyebut isi cakupan',
  app.includes('Kartu mengikuti <b>isi registrasi dalam cakupan Anda</b>'));
cek('kartu tahap generik lama hilang',
  !app.includes("berkas baru masuk"));

// Tabel rapi: colgroup seimbang + kepala utuh + meta.
cek('tabel colgroup 9 kolom',
  app.includes('reg-table-v444') && app.includes('reg-col-klien')
  && app.includes('reg-col-petugas') && app.includes('reg-col-aksi'));
cek('kepala Petugas Penerima utuh',
  app.includes('<th>Petugas Penerima</th>'));
cek('nama + meta layanan/penjamin baris kecil',
  app.includes('reg-nama-v444')
  && app.includes('<span class="meta-v407">Layanan:')
  && app.includes('<span class="meta-v407">Penjamin:'));
cek('nomor register sel khusus utuh',
  app.includes('reg-sel-noreg-v444'));
cek('aksi sejajar rapi',
  app.includes('reg-aksi-v444'));
for (const frag of [
  'table.reg-table-v444 .reg-col-klien{width:23%}',
  'table.reg-table-v444 th{white-space:normal',
  '.reg-sel-noreg-v444{white-space:nowrap',
  '.reg-aksi-v444 button{white-space:nowrap}',
]) cek('css: ' + frag.slice(0, 40), css.includes(frag));
cek('HP kartu Aksi kaki tetap',
  css.includes('table.reg-table td[data-label="Aksi"]'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
