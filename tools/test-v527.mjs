// v5.27 — Surat Perintah Mobile bisa dilihat lagi
// (Fayhsa 31 Des 2026 16:52 WIB): sesudah tugas selesai
// Detail Tugas Mobile kehilangan jalan membuka PDF karena
// sprint_rencana hanya tugas berjalan dan kartu sprint
// hanya nomor tanpa id.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.27', app.includes("APP_VERSION = 'v5.27'"));
// Server: baris terbit tertaut tugas/Litmas selalu dikirim.
cek('helper sprintTerbitTugasMobileV527 buku TERCATAT bukan NOMOR_SAJA',
  server.includes('function sprintTerbitTugasMobileV527(tugasId, litmasId)')
  && server.includes("WHERE status='TERCATAT'")
  && server.includes("cara<>'NOMOR_SAJA'"));
cek('detail tugas mobile mengirim sprint_terbit + sprint ber-id',
  server.includes('sprint_terbit: sprintTerbitTugasMobileV527(')
  && server.includes('sprint: sprintMobileV364(lit, t.id)'));
cek('sprintMobileV364 membawa id + bisa_cetak, buku saja tetap tampil',
  server.includes('id: akhir ? akhir.id : null')
  && server.includes('bisa_cetak: !!akhir')
  && server.includes('if (!view && !akhir) return null;'));
cek('ambil-nomor-sprint mengirim surat ber-id',
  server.includes('surat: suratPerintahMobileV364(hasil.catatan), // v5.27'));
// Cetak mobile: pic sendiri atau PK pemilik tugas tertaut.
const cetak = server.slice(
  server.indexOf("app.get('/api/mobile/v1/surat-perintah/:id/cetak'"),
  server.indexOf("app.get('/api/mobile/v1/wajib-lapor'"));
cek('cetak mobile: pic sendiri atau PK pemilik tugas tertaut',
  cetak.includes('const milikSendiri')
  && cetak.includes('FROM tugas_pk')
  && cetak.includes('if (!r || (!milikSendiri && !tugasSaya))'));
cek('cetak mobile: BATAL + NOMOR_SAJA tetap ditolak',
  cetak.includes("r.status === 'BATAL'")
  && cetak.includes("r.cara === 'NOMOR_SAJA'"));
// Mobile: daftar terbit + tombol Lihat selalu tampil di kartu.
cek('mobile membaca detail.sprint_terbit (cadangan sprint_rencana)',
  mobile.includes('const sprintTerbitV527 = (detail && detail.sprint_terbit)'));
cek('mobile tombol Lihat Surat Perintah per baris terbit',
  mobile.includes('sprintTerbitV527.map((sp) => (')
  && mobile.includes("'Lihat Surat Perintah'")
  && mobile.includes('lihatPdfSprintV527(sp)'));
cek('mobile lihat PDF unduh + preview mime pdf',
  mobile.includes('async function lihatPdfSprintV527(sp)')
  && mobile.includes('unduhPdfSuratPerintah(sp.id, nama)')
  && mobile.includes("mimeType: 'application/pdf', title: 'Surat Perintah'"));
cek('mobile ambil nomor menyimpan id surat',
  mobile.includes('id: data.surat && data.surat.id'));
cek('mobile tiket sukses membaca data.surat bukan hanya data.catatan',
  mobile.includes('const catatanId = (data.surat && data.surat.id)'));
cek('mobile Ambil Nomor hilang bila sudah ada terbit',
  mobile.includes('!sprintTerbitV527.length'));
cek('penanda bundle mobile diperbarui',
  mobile.includes('Bundle 31 Des 2026 · Surat Perintah bisa dilihat lagi'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
