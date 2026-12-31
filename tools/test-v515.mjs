// v5.15 — Pilihan Kirim Srikandi muncul lagi
// (Fayhsa 31 Des 2026 15:42 WIB "gak ada pilihannya"):
// tahap server sesudah diputuskan terbaca SIDANG_TPP
// sehingga aturan menunggu keputusan menelan aksi
// Kirim Srikandi; modal juga menutup pilihan PDF hanya
// karena status SELESAI walau dokumen belum terunggah.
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
cek('APP_VERSION v5.15', app.includes("APP_VERSION = 'v5.20'"));

const awal = app.indexOf('function tugasSelesaiDetailLangsungV519(t) {');
const akhir = app.indexOf('\nfunction renderTugasSayaTable()', awal);
const buat = new Function('fanAksiHTMLV408', 'esc',
  app.slice(awal, akhir) + '\nreturn aksiTugasHTML;');
let tertangkap = [];
const mentah = buat((id, items) => { tertangkap = items; return ''; },
  x => String(x));
const aksi = t => { mentah(t); return tertangkap.map(i => i.label); };
const dasar = { id: 1, klien_id: 2, kedudukan_id: 3, litmas_id: 4,
  status: 'DIPROSES', jenis_tugas: 'Laksanakan Litmas PB',
  klien_nama: 'Contoh',
  sprint_rencana: { keperluan_sprint: [{ terbit: { nomor: 'X/1' } }] } };
const ps = (lebih = {}) => ({ diputuskan: 1, keputusan: 'Disetujui',
  nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
  status: null, dokumen_id: null, ...lebih });

// Kasus Fayhsa: tahap masih SIDANG_TPP walau diputuskan+bernomor.
const kasus = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'SIDANG_TPP', pengiriman_srikandi: ps() } });
cek('diputuskan+bernomor tahap SIDANG_TPP: Kirim Srikandi + Detail',
  kasus.join('|') === 'Kirim Srikandi|Detail', kasus.join('|'));

const final = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: ps() } });
cek('tahap FINALISASI bernomor: Kirim Srikandi + Detail',
  final.join('|') === 'Kirim Srikandi|Detail', final.join('|'));

const statusSelesai = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI',
  pengiriman_srikandi: ps({ status: 'SELESAI' }) } });
cek('status SELESAI tanpa dokumen: pilihan Kirim tetap muncul',
  statusSelesai.join('|') === 'Kirim Srikandi|Detail',
  statusSelesai.join('|'));

const belumNomor = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'SIDANG_TPP',
  pengiriman_srikandi: ps({ nomor_surat_keluar: null }) } });
cek('diputuskan belum nomor: hanya Detail (v5.05 utuh)',
  belumNomor.join('|') === 'Detail', belumNomor.join('|'));

const menunggu = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'SIDANG_TPP',
  pengiriman_srikandi: ps({ diputuskan: 0, keputusan: 'Diajukan',
    nomor_surat_keluar: null }) } });
cek('menunggu keputusan: hanya Detail',
  menunggu.join('|') === 'Detail', menunggu.join('|'));

const perbaikan = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'SIDANG_TPP',
  pengiriman_srikandi: ps({ keputusan: 'Perlu Perbaikan' }) } });
cek('Perlu Perbaikan: tanpa Kirim Srikandi (loop v5.12)',
  !perbaikan.includes('Kirim Srikandi'), perbaikan.join('|'));

const sudahDokumen = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI',
  pengiriman_srikandi: ps({ dokumen_id: 9, status: 'SELESAI' }) } });
cek('dokumen final terunggah: tanpa Kirim Srikandi lagi',
  !sudahDokumen.includes('Kirim Srikandi'), sudahDokumen.join('|'));

// Modal: pilihan PDF hilang hanya bila dokumen terunggah.
cek('modal selesai hanya dari dokumen_id',
  app.includes('const selesai508 = !!ps.dokumen_id;')
  && !app.includes("const selesai508 = ps.status === 'SELESAI'"));
cek('modal tetap pilihan PDF + satu tombol Unggah PDF & Selesaikan',
  app.includes('PDF bertandatangan<input type="file" id="finFile"')
  && app.includes('Unggah PDF &amp; Selesaikan'));

// Server: tahap FINALISASI sesudah diputuskan final.
cek('server tahap FINALISASI sesudah diputuskan',
  server.includes("? 'FINALISASI' : 'SIDANG_TPP'"));
cek('server Perlu Perbaikan bukan FINALISASI',
  server.includes("pengirimanSrikandi.keputusan !== 'Perlu Perbaikan'"));
cek('aksi berikutnya jalan di tahap FINALISASI',
  server.includes("tahap === 'SIDANG_TPP' || tahap === 'FINALISASI'"));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
