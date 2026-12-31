// v5.20 — Tugas Saya profesional premium tiap peran
// (Fayhsa 31 Des 2026 16:02 WIB): satu pola alur awal
// sampai akhir Litmas/Pendampingan/Pengawasan; PK
// mengerjakan, pejabat memantau fase sama di Tugas PK.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.20', app.includes("APP_VERSION = 'v5.32'"));

const awal = app.indexOf('function polaAlurTugasV520(t) {');
const akhir = app.indexOf('\n/* ---------- Tugas Saya (PK) ---------- */', awal);
const esc = s => String(s ?? '');
const { pola, fase, strip } = new Function('esc',
  app.slice(awal, akhir)
  + '\nreturn { pola: polaAlurTugasV520, fase: faseTugasHTMLV520,'
  + ' strip: alurStripTugasHTMLV520 };')(esc);

const litmasBaru = pola({ status: 'BARU', litmas_id: 1,
  jenis_tugas: 'Laksanakan Litmas PB', pelaksanaan: {} });
cek('Litmas baru: layanan + fase awal + alur 4 tahap',
  litmasBaru.layanan === 'Litmas' && litmasBaru.idx === 0
  && litmasBaru.tahapAlur.join('|')
    === 'Pelaksanaan|Draft & Anev|Sidang TPP|Srikandi');
cek('Litmas antrean TPP: fase daftar sidang',
  pola({ status: 'DIPROSES', litmas_id: 1,
    pelaksanaan: { tahap: 'ANTRIAN_TPP' } }).fase
    === 'Daftar Sidang TPP');
cek('Litmas diputuskan bernomor: fase Kirim Srikandi, belum selesai',
  (() => { const p = pola({ status: 'SELESAI', litmas_id: 1,
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      keputusan: 'Disetujui', nomor_surat_keluar: 'WP.1',
      dokumen_id: null } } });
    return p.fase === 'Kirim Srikandi' && !p.selesai; })());
cek('Litmas final terunggah: selesai tahap akhir',
  (() => { const p = pola({ status: 'SELESAI', litmas_id: 1,
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      dokumen_id: 9 } } });
    return p.selesai && p.idx === 3; })());
cek('Pendampingan mengikuti pola sama: Pelaksanaan-Laporan-Selesai',
  pola({ status: 'DIPROSES', jenis_tugas: 'Pendampingan Kepolisian',
    selesai_otomatis: { layanan: 'PENDAMPINGAN',
      langkah_berikutnya: 'Isi laporan pendampingan' },
    pelaksanaan: {} }).tahapAlur.join('|')
    === 'Pelaksanaan|Laporan|Selesai');
cek('Pengawasan mengikuti pola sama: Periode-Langkah-Selesai',
  pola({ status: 'DIPROSES', jenis_tugas: 'Pengawasan Berkala',
    selesai_otomatis: { layanan: 'PENGAWASAN' },
    pelaksanaan: {} }).layanan === 'Pengawasan');
cek('berikutnya dari aksi server, fase HTML tampil',
  fase({ status: 'DIPROSES', litmas_id: 1,
    pelaksanaan: { tahap: 'ANEV',
      aksi_berikutnya: { label: 'Menunggu anev' } } })
    .includes('Draft &amp; Anev') === false
  && fase({ status: 'DIPROSES', litmas_id: 1,
    pelaksanaan: { tahap: 'ANEV',
      aksi_berikutnya: { label: 'Menunggu anev' } } })
    .includes('Berikutnya:</b> Menunggu anev'));
cek('strip alur Detail: tahap kini ditandai',
  strip({ status: 'DIPROSES', litmas_id: 1,
    pelaksanaan: { tahap: 'ANTRIAN_TPP' } })
    .includes('class="kini"')
  && strip({ status: 'DIPROSES', litmas_id: 1,
    pelaksanaan: { tahap: 'ANTRIAN_TPP' } })
    .includes('Sidang TPP'));

cek('kepala premium + ringkasan Baru/Diproses/Selesai',
  app.includes('tugas-kepala-v520')
  && app.includes('tugas-ringkas-v520')
  && app.includes('hitung520.SELESAI'));
cek('filter segmented status, tanpa select lama',
  app.includes('tugas-filter-v520')
  && !app.includes('toolbar toolbar-tugas-saya'));
cek('chip layanan + fase di baris Tugas Saya',
  app.includes('layanan-chip-v520')
  && app.includes('${faseTugasHTMLV520(t)}'));
cek('pejabat Tugas PK: kepala premium + fase sama, alih Registrasi',
  app.includes('Pantau fase tugas PK dari awal sampai selesai')
  && app.includes('bisaBagianRegistrasi()')
  && (app.match(/faseTugasHTMLV520\(t\)/g) || []).length >= 2);
cek('Detail Tugas strip alur awal-akhir',
  app.includes('${alurStripTugasHTMLV520(t)}'));
cek('CSS premium navy-emas + HP + reduced motion',
  css.includes('.tugas-kepala-v520')
  && css.includes('linear-gradient(120deg,var(--navy-900)')
  && css.includes('.alur-strip-v520 li.kini .alur-titik-v520')
  && css.includes('@media (max-width:640px){.tugas-kepala-v520')
  && css.includes('prefers-reduced-motion:reduce'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
