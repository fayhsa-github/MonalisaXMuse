// v4.18 — bukti Litmas dua tahap klien/penjamin,
// limpahan satu tahap penjamin (Fayhsa 29 Des 2026
// 10:38 WIB). Gerbang draft sesuai tahap.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { tahapBuktiV418, kekuranganTahapV418 } =
  require('../lib/bukti-dua-tahap-v418.js');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const mobile = fs.readFileSync(new URL('../../monalisa-mobile/App.js', import.meta.url), 'utf8');
const apiMobile = fs.readFileSync(new URL('../../monalisa-mobile/src/api.js', import.meta.url), 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };

// Bukan limpahan: dua tahap, urutan klien lalu penjamin.
const kosong = tahapBuktiV418({});
cek('bukan limpahan dua tahap klien+penjamin',
  kosong.length === 2 && kosong[0].kode === 'KLIEN'
  && kosong[1].kode === 'PENJAMIN');
cek('tahap klien kurang foto+surat klien',
  kosong[0].kurang.join('|') ===
  'foto wawancara klien|surat tugas Srikandi Kunjungan Klien (PDF)');
cek('tahap penjamin kurang surat penjamin, foto diminta',
  kosong[1].kurang.join('|') ===
  'surat tugas Srikandi Kunjungan Penjamin (PDF)'
  && kosong[1].diminta.includes('foto penjamin')
  && kosong[1].diminta.includes('foto rt/rw'));

// Tahap klien selesai sendiri, penjamin belum: draft tertahan.
const klienSaja = tahapBuktiV418({ fotoKlien: 1, suratKlien: 1 });
cek('tahap klien selesai, penjamin belum',
  klienSaja[0].selesai === 1 && klienSaja[1].selesai === 0
  && kekuranganTahapV418(klienSaja).length === 1);

// Semua wajib ada: dua tahap selesai walau foto
// penjamin/RT-RW belum (diminta, tidak menghalangi v2.70).
const lengkap = tahapBuktiV418({ fotoKlien: 1, suratKlien: 1,
  suratPenjamin: 1 });
cek('dua tahap selesai = gerbang draft lolos',
  lengkap.every(t => t.selesai)
  && kekuranganTahapV418(lengkap).length === 0);

// Limpahan: satu tahap penjamin, foto penjamin wajib.
const limpah = tahapBuktiV418({ limpah: 1 });
cek('limpahan satu tahap penjamin saja',
  limpah.length === 1 && limpah[0].kode === 'PENJAMIN'
  && limpah[0].kurang.includes('foto penjamin (Litmas limpahan)'));
const limpahLengkap = tahapBuktiV418({ limpah: 1,
  fotoPenjamin: 1, suratPenjamin: 1 });
cek('limpahan tahap penjamin selesai', limpahLengkap[0].selesai === 1);

// Ambigu: surat salah satu memenuhi gerbang lama.
const ambigu = tahapBuktiV418({ ambigu: 1, fotoKlien: 1,
  suratPenjamin: 1 });
cek('ambigu satu surat cukup', ambigu.every(t => t.selesai));
const ambiguKosong = tahapBuktiV418({ ambigu: 1, fotoKlien: 1 });
cek('ambigu tanpa surat tertahan',
  kekuranganTahapV418(ambiguKosong)
    .includes('surat tugas dari Srikandi (PDF)'));

// Web: dua seksi tahap + unggah per tahap + status.
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.90'"));
cek('modal dua seksi tahap', app.includes('data-tahap-bukti="KLIEN"')
  && app.includes('data-tahap-bukti="PENJAMIN"')
  && app.includes('Tahap 1 — Kunjungan Klien')
  && app.includes('Tahap 2 — Kunjungan Penjamin'));
cek('unggah per tahap', app.includes("submitBuktiLangkah(${t.id}, ${t.litmas_id}, 'KLIEN')")
  && app.includes("submitBuktiLangkah(${t.id}, ${t.litmas_id}, 'PENJAMIN')")
  && app.includes("tahapBukti === 'KLIEN' ? semuaSlotFoto.slice(0, 1)"));
cek('catatan di tahap penjamin', app.includes('mLangkahCatatan')
  && app.includes("tahapBukti === 'KLIEN' ? null"));
cek('detail chip tahap bukti', app.includes('Tahap bukti')
  && app.includes('pel.tahap_bukti'));
cek('css tahap', css.includes('.bukti-tahap-v418{'));

// Server: satu sumber tahap + gerbang draft dari tahap.
cek('server tahap_bukti satu sumber',
  server.includes("require('./lib/bukti-dua-tahap-v418')")
  && server.includes('tahap_bukti: tahapBuktiV418'));
cek('gerbang draft dari tahap',
  server.includes('kekuranganTahapV418(')
  && server.includes('tahapBuktiV418.every(t => t.selesai)'));
cek('mobile detail tahap_bukti',
  server.includes('tahap_bukti: lit ? statusPelaksanaanLitmas(lit).tahap_bukti'));

// Mobile: kartu tahap + pilihan jenis foto per tahap.
cek('mobile kartu tahap bukti', mobile.includes('Tahap Bukti')
  && mobile.includes('t.tahap_bukti'));
cek('mobile pilihan foto per tahap',
  mobile.includes("'Foto Wawancara Klien', 'Foto klien'")
  && mobile.includes("'Foto Penjamin', 'Foto penjamin'")
  && mobile.includes('jenis_bukti: jenisBukti'));
cek('api mobile kirim jenis_bukti',
  apiMobile.includes("f.append('jenis_bukti', item.jenis_bukti)"));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
