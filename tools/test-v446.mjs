// v4.46 — label dokumen Assign dinamis per jenis, Lokasi
// Serah Terima + tulisan WAJIB sidik jari dihilangkan dari
// form, Tanggal Registrasi (Fayhsa 29 Des 2026
// 20:41-20:44 WIB). Data karangan.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const bacaSrc = readFileSync('lib/baca-surat-usulan-v303.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  execFileSync('node', ['--check', 'lib/baca-surat-usulan-v303.js'], { stdio: 'pipe' });
  execFileSync('node', ['--check', 'lib/label-dokumen-assign-v446.js'], { stdio: 'pipe' });
  cek('node --check app.js + lib', true); }
catch { cek('node --check app.js + lib', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.72'"));

const req = createRequire(import.meta.url);
const lib = req('../lib/label-dokumen-assign-v446.js');
const baca = req('../lib/baca-surat-usulan-v303.js');

// Matriks label per jenis (lib = satu sumber aturan).
const kasus = [
  ['Litmas PB', 'Dewasa', null, 'Nomor Surat Masuk', 'Tanggal Surat Masuk'],
  ['Litmas Diversi', 'Anak', null, 'Nomor Surat Masuk', 'Tanggal Surat Masuk'],
  ['Diversi Pengadilan', 'Anak', null, 'Nomor Surat Masuk', 'Tanggal Surat Masuk'],
  ['Pembimbingan PB', 'Dewasa', null, 'Nomor SK', 'Tanggal SK'],
  ['Pembimbingan Asimilasi', 'Dewasa', null, 'Nomor SK', 'Tanggal SK'],
  ['Pembimbingan PB', 'Anak', null, 'Nomor Putusan', 'Tanggal Putusan'],
  ['Pembimbingan Latihan Kerja Anak', 'Anak', null, 'Nomor Putusan', 'Tanggal Putusan'],
  ['Pendampingan Kepolisian', 'Anak', null,
    'Nomor Surat Permintaan Pendampingan', 'Tanggal Surat Permintaan Pendampingan'],
  ['Pra-Penuntutan', 'Dewasa', null,
    'Nomor Surat Permintaan Pendampingan', 'Tanggal Surat Permintaan Pendampingan'],
  ['Pidana Kerja Sosial', 'Dewasa', null, 'Nomor Putusan', 'Tanggal Putusan'],
  ['Pidana Pengawasan', 'Dewasa', null, 'Nomor Putusan', 'Tanggal Putusan'],
  ['After Care', 'Dewasa', null,
    'Nomor SK Kepala Bapas', 'Tanggal SK Kepala Bapas'],
  ['Litmas PB', 'Dewasa', 'PELIMPAHAN',
    'Nomor Surat Pelimpahan', 'Tanggal Surat Pelimpahan'],
];
for (const [jenis, kat, pen, nomor, tanggal] of kasus) {
  const l = lib.labelDokumenAssignV446(jenis, kat, pen);
  cek(`label ${jenis}/${kat}${pen ? '/' + pen : ''} = ${nomor}`,
    l.nomor === nomor && l.tanggal === tanggal, JSON.stringify(l));
}

// Cermin app.js sama persis dengan lib untuk semua kasus.
const mHelper = app.match(/function labelDokumenAssignV446[\s\S]*?\n\}\n\/\/ v4\.46 — label chip/);
const mClue = app.match(/function labelClueSuratV446[\s\S]*?\n\}\n/);
cek('helper label + chip ada di app.js', !!mHelper && !!mClue);
if (mHelper && mClue) {
  const buat = new Function(mHelper[0].replace(/\n\/\/ v4\.46 — label chip$/, '')
    + mClue[0] + '; return { labelDokumenAssignV446, labelClueSuratV446 };');
  const ui = buat();
  cek('cermin app.js = lib untuk semua kasus',
    kasus.every(([jenis, kat, pen]) => {
      const a = ui.labelDokumenAssignV446(jenis, kat, pen);
      const b = lib.labelDokumenAssignV446(jenis, kat, pen);
      return a.nomor === b.nomor && a.tanggal === b.tanggal;
    }));
  cek('chip dasar hukum mengikuti jenis: SK dewasa / Putusan anak',
    ui.labelClueSuratV446({ field: 'dasar_hukum_nomor', label: 'Nomor SK' },
      'Pembimbingan PB', 'Dewasa', null) === 'Nomor SK'
    && ui.labelClueSuratV446({ field: 'dasar_hukum_nomor', label: 'Nomor SK' },
      'Pembimbingan Latihan Kerja Anak', 'Anak', null) === 'Nomor Putusan'
    && ui.labelClueSuratV446({ field: 'tgl_surat_permintaan', label: 'x' },
      'Litmas PB', 'Dewasa', null) === 'Tanggal Surat Masuk'
    && ui.labelClueSuratV446({ field: 'tgl_mulai_layanan', label: 'x' },
      'Litmas PB', 'Dewasa', null) === 'Tanggal Registrasi');
}

// Form wizard: label dinamis, generik gabungan hilang,
// field tujuan + nilai tersimpan tidak berubah.
cek('label gabungan lama hilang dari app.js',
  !app.includes('Nomor surat masuk / SK / putusan')
  && !app.includes('Tanggal surat masuk / SK / putusan'));
cek('penerimaan memakai label dinamis labelDok',
  app.includes('<label>${esc(labelDok.nomor)}</label><input id="wNoSuratMasuk"')
  && app.includes('<label>${esc(labelDok.tanggal)}</label><input id="wTglSuratMasuk"'));
cek('modal B1 label dasar hukum dinamis, gabungan hilang',
  !app.includes('Nomor SK / penetapan / putusan')
  && app.includes('perbaruiLabelDasarHukumB1V446(this.value)')
  && app.includes('id="mB1DhNomorLabel">Nomor SK</span>'));
cek('chip wizard berlabel dinamis + toast dinamis',
  app.includes('Dari surat — ${esc(labelClueSuratV446(c, REGW.layananForm')
  && app.includes("labelClueSuratV446(c, REGW.layananForm && REGW.layananForm.jenis"));
cek('chip Ubah Assign berlabel dinamis',
  app.includes('labelClueSuratV446(c, UBAH_ASSIGN.form.jenis'));
cek('clue klik-Pakai tidak menimpa tanpa klik',
  app.includes('function pasangClueSuratV303()')
  && !/function pasangClueSuratV303\(\) \{[\s\S]*?input\.value =/.test(
    app.slice(app.indexOf('function pasangClueSuratV303()'),
      app.indexOf('function pakaiClueSuratV303'))));

// Lokasi Serah Terima + WAJIB sidik jari hilang dari form;
// kolom + aturan turunan server tetap, data lama utuh
// (form tidak mengirim lokasi -> server tidak menimpa).
cek('Lokasi Serah Terima hilang dari form app.js',
  !app.includes('Lokasi serah terima') && !app.includes('wLokasiSerah')
  && !app.includes('lokasiSerah') && !app.includes('wWrapPosBapas'));
cek('form tidak mengirim lokasi_serah_terima',
  !app.includes('lokasi_serah_terima: REGW'));
cek('kolom lokasi_serah_terima server tetap ada',
  server.includes("addCol('klien', 'lokasi_serah_terima'"));
cek('server hanya menulis lokasi bila dikirim (data lama utuh)',
  server.includes('if (b.lokasi_serah_terima !== undefined) { sets.push')
  && server.includes('if (regSerah.lokasi_serah_terima !== undefined) { setsSerah.push'));
cek('tulisan WAJIB sidik jari hilang, elemen info hilang',
  !app.includes('WAJIB sidik jari') && !app.includes('wPenyerahanInfo'));
cek('aturan turunan wajib sidik jari server tetap',
  server.includes('wajibSidikJariDariPenyerahan'));

// Tanggal Registrasi: wizard (termasuk Latihan Kerja),
// Ubah Assign, chip/lib; label lama hilang.
cek('wizard Tanggal Registrasi (semua jenis incl. Latihan Kerja)',
  app.includes('<label>Tanggal Registrasi <span class="req">*</span></label><input id="wLayananMulai"')
  && !app.includes('Tanggal mulai layanan / pembimbingan')
  && !app.includes('Tanggal registrasi / mulai latihan kerja'));
cek('Ubah Assign Tanggal Registrasi',
  app.includes('<label>Tanggal Registrasi <span class="req">*</span></label><input id="uAssignMulai"'));
cek('lib chip Tanggal Registrasi, target sama',
  bacaSrc.includes("tgl_mulai_layanan: { label: 'Tanggal Registrasi', target: 'wLayananMulai'")
  && !bacaSrc.includes("label: 'Tanggal mulai layanan'"));

// Pembaca dokumen karangan: clue label + target benar.
const sk = baca.parseTeksSuratUsulanV303([
  'KEPUTUSAN MENTERI IMIGRASI DAN PEMASYARAKATAN',
  'TENTANG PEMBEBASAN BERSYARAT',
  'NOMOR : PAS-1234.PK.05.09 Tahun 2026',
  'TANGGAL : 12 November 2026',
  'Tanggal Pelaksanaan : 20-11-2026',
].join('\n'), 'teks');
const clueSk = Object.fromEntries(sk.clue.map(c => [c.field, c]));
cek('clue SK: Nomor SK/Tanggal SK ke field yang sama',
  clueSk.dasar_hukum_nomor?.label === 'Nomor SK'
  && clueSk.dasar_hukum_nomor?.target === 'wNoSuratMasuk'
  && clueSk.dasar_hukum_tanggal?.label === 'Tanggal SK'
  && clueSk.dasar_hukum_tanggal?.target === 'wTglSuratMasuk'
  && clueSk.dasar_hukum_tanggal?.nilai === '2026-11-12',
  JSON.stringify(sk.clue));
cek('clue tanggal pelaksanaan = Tanggal Registrasi',
  clueSk.tgl_mulai_layanan?.label === 'Tanggal Registrasi'
  && clueSk.tgl_mulai_layanan?.target === 'wLayananMulai'
  && clueSk.tgl_mulai_layanan?.nilai === '2026-11-20');
const surat = baca.parseTeksSuratUsulanV303([
  'LEMBAGA PEMASYARAKATAN KELAS I KARANGAN',
  'PERMINTAAN PENELITIAN KEMASYARAKATAN',
  'Nomor : W10-123.PK.07.01/2026',
  'Tanggal : 6 Desember 2026',
].join('\n'), 'teks');
const clueSurat = Object.fromEntries(surat.clue.map(c => [c.field, c]));
cek('clue Litmas: Nomor/Tanggal Surat Masuk ke field yang sama',
  clueSurat.no_surat_permintaan?.label === 'Nomor Surat Masuk'
  && clueSurat.no_surat_permintaan?.target === 'wNoSuratMasuk'
  && clueSurat.tgl_surat_permintaan?.label === 'Tanggal Surat Masuk'
  && clueSurat.tgl_surat_permintaan?.target === 'wTglSuratMasuk'
  && clueSurat.tgl_surat_permintaan?.nilai === '2026-12-06',
  JSON.stringify(surat.clue));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
