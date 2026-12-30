// Uji v4.05 — standar UI Monalisa + Detail Tugas pola
// baku (Fayhsa 29 Des 2026 09:08 WIB): kepala ringkas
// status+tenggat, timeline checkpoint vertikal, aksi
// kaki sticky satu utama. Statis, tanpa Playwright.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const standar = existsSync('docs/standar-ui-monalisa.md')
  ? readFileSync('docs/standar-ui-monalisa.md', 'utf8') : '';
const skillPath = process.env.HOME
  + '/workspace/custom-skills/monalisa_ui_standard/SKILL.md';
const skill = existsSync(skillPath)
  ? readFileSync(skillPath, 'utf8') : '';

console.log('== Versi + sintaks ==');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.50',
  app.includes("const APP_VERSION = 'v4.79';"));

console.log('== Standar + skill ==');
cek('dokumen standar ada', standar.length > 2000);
for (const kata of ['GOV.UK', 'IBM Carbon', 'Stripe',
  'satu tombol utama', 'Tanya sekali', 'satu baris',
  'HP satu kolom', 'Modal tidak bertumpuk',
  'Nama berkas mentah', 'navy', 'Plus Jakarta Sans',
  'timeline vertikal', 'kaki sticky']) {
  cek('standar menyebut: ' + kata,
    standar.toLowerCase().includes(kata.toLowerCase()));
}
cek('skill monalisa_ui_standard ada', skill.length > 1000);
cek('skill menunjuk dokumen standar',
  skill.includes('docs/standar-ui-monalisa.md'));

console.log('== Detail Tugas v4.05 ==');
const awal = app.indexOf('function openDetailTugasModal');
const akhir = app.indexOf('// v3.97 — catatan khusus', awal);
const detail = app.slice(awal, akhir);
cek('judul modal singkat Detail Tugas',
  detail.includes("openModal('Detail Tugas',"));
cek('kepala ringkas nama + badge status',
  detail.includes('detail-kepala-v405')
  && detail.includes('tugasBadgeHTML(t)'));
cek('chip tenggat/jadwal + berikutnya',
  detail.includes('detail-chip-v405')
  && detail.includes('Berikutnya:'));
cek('timeline checkpoint vertikal dipakai',
  detail.includes('checkpointTimelineHTMLV405(t)'));
cek('grid checkpoint lama tidak di Detail',
  !detail.includes('checkpointDetailHTMLV402(t)'));
cek('bagian Bukti tetap', detail.includes('>Bukti</div>')
  && detail.includes('checklistTugasHTML(t)'));
cek('aksi di kaki modal (argumen ketiga openModal)',
  /Profil Klien<\/button>[\s\S]*Unggah Bukti<\/button>/.test(detail)
  && detail.indexOf('Profil Klien') > detail.indexOf('checklistTugasHTML'));
cek('satu tombol utama di Detail',
  (detail.match(/class="primary"/g) || []).length === 2
  && detail.includes("t.litmas_id ? `<button class=\"primary\"")
  && detail.includes('>Tutup</button>'));
cek('tidak ada tombol aksi dobel di badan',
  !detail.includes('detail-aksi-v402'));
cek('fungsi timeline: berikut emas + tanggal jujur',
  app.includes('function checkpointTimelineHTMLV405')
  && app.includes("i === idxBerikut ? ' berikut'"));
cek('CSS timeline vertikal + titik + garis',
  css.includes('.timeline-v405')
  && css.includes('.timeline-baris-v405::before')
  && css.includes('.timeline-baris-v405.sudah .timeline-titik-v405'));
cek('CSS kepala + chip token navy-emas',
  css.includes('.detail-kepala-v405')
  && css.includes('border-color:var(--gold)'));
cek('CSS HP satu kolom ringkasan',
  css.includes('.detail-ringkas-v405{grid-template-columns:1fr;gap:2px}'));
cek('kaki modal sticky bawaan tetap',
  /\.modal-foot\{position:sticky;bottom:0/.test(css));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
