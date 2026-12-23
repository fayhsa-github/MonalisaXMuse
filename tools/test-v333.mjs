// v3.33 — submenu AI + Tampilan Login dipecah kartu section
// seperti Komunikasi (Fayhsa 24 Des 2026 01:44 WIB).
// Sandbox tanpa Playwright.
import fs from 'node:fs';
const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
const agents = fs.readFileSync('AGENTS.md', 'utf8');
const arsip = fs.readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => {
  if (ok) { lulus++; console.log('  ok  ' + nama); }
  else { gagal++; console.log('  GAGAL ' + nama); }
};
const hitung = (s, re) => (s.match(re) || []).length;
const ai = app.slice(app.indexOf('async function afMuatAi()'),
  app.indexOf('function afAiPenyediaBerubah()'));
const slide = app.slice(app.indexOf('async function afMuatSlideLogin()'),
  app.indexOf('async function afTambahSlideLogin()'));

console.log('== Versi + definisi ==');
cek('APP_VERSION v3.33', app.includes("const APP_VERSION = 'v3.44';"));
cek('AGENTS + arsip memuat v3.33',
  agents.includes('v3.33') && arsip.includes('## Definisi v3.33'));

console.log('== AI: empat kartu section terpisah ==');
cek('label kelompok AI menyebut section-nya',
  app.includes("kelompokAdmin('Penyedia AI, Sempurnakan Kalimat PK, Chatbot Mona & aktivitas AI', kartuAi)")
  && !app.includes('Pengaturan AI — satu kelompok'));
cek('kartu Penyedia AI + Sempurnakan + Mona + Aktivitas berurutan',
  ai.indexOf('<h3>Penyedia AI</h3>') > -1
  && ai.indexOf('<h3>Penyedia AI</h3>') < ai.indexOf('<h3>Sempurnakan Kalimat PK</h3>')
  && ai.indexOf('<h3>Sempurnakan Kalimat PK</h3>') < ai.indexOf('<h3>Chatbot Mona</h3>')
  && ai.indexOf('<h3>Chatbot Mona</h3>') < ai.indexOf('<h3>Aktivitas AI</h3>'));
cek('empat kartu admin-kartu dalam satu admin-grid satu kolom',
  hitung(ai, /class="card admin-kartu/g) === 4
  && ai.includes('el.innerHTML = `<div class="admin-grid">')
  && css.includes('.admin-panel .admin-grid{grid-template-columns:1fr'));
cek('penyedia + Google box utuh di kartu Penyedia',
  ai.includes('name="afAiPenyedia" value="lokal"')
  && ai.includes('name="afAiPenyedia" value="google"')
  && ai.includes('id="afAiGoogleBox"') && ai.includes('id="afAiGoogleKey"')
  && ai.includes('id="afAiGoogleModel"') && ai.includes('id="afAiKonfirmasiGoogle"')
  && ai.indexOf('id="afAiGoogleBox"') < ai.indexOf('<h3>Sempurnakan Kalimat PK</h3>'));
cek('saklar + batas + simpan utuh di kartu Sempurnakan',
  ai.indexOf('id="afAiAktif"') > ai.indexOf('<h3>Sempurnakan Kalimat PK</h3>')
  && ai.indexOf('id="afAiAktif"') < ai.indexOf('<h3>Chatbot Mona</h3>')
  && ai.includes('id="afAiBatas"') && ai.includes('onclick="afSimpanAi()"'));
cek('Mona AI lokal + saklar sama, tanpa kontrol dobel',
  ai.includes('Mona selalu memakai AI Lokal')
  && ai.includes('mengikuti saklar fitur AI di kartu Sempurnakan Kalimat PK')
  && hitung(ai, /id="afAiAktif"/g) === 1
  && hitung(ai, /id="afAiGoogleKey"/g) === 1);
cek('aktivitas/log di kartu sendiri',
  ai.indexOf('Catatan pemakaian terakhir') > ai.indexOf('<h3>Aktivitas AI</h3>')
  && ai.includes('Belum ada pemakaian tercatat.'));
cek('judul kartu AI tunggal lama hilang',
  !ai.includes('<h3>AI — Sempurnakan Kalimat PK</h3>'));

console.log('== Tampilan Login: tiga kartu section terpisah ==');
cek('label kelompok login menyebut section-nya',
  app.includes("kelompokAdmin('Urutan carousel, slide Instagram & daftar slide', kartuSlideLogin)")
  && !app.includes('admin-ket-carousel'));
cek('kartu Urutan/Status + Tambah + Daftar berurutan',
  slide.indexOf('<h3>Urutan &amp; Status Carousel Login</h3>') > -1
  && slide.indexOf('<h3>Urutan &amp; Status Carousel Login</h3>') < slide.indexOf('<h3>Tambah Slide Instagram</h3>')
  && slide.indexOf('<h3>Tambah Slide Instagram</h3>') < slide.indexOf('<h3>Daftar Slide, Preview &amp; Caption</h3>'));
cek('tiga kartu admin-kartu dalam satu admin-grid',
  hitung(slide, /class="card admin-kartu/g) === 3
  && slide.includes('el.innerHTML = `<div class="admin-grid">'));
cek('urutan carousel + hitungan aktif di kartu status',
  slide.includes('Kutipan PASTI → slide Instagram aktif → berita pemasyarakatan')
  && slide.includes('slide aktif</span>'));
cek('form tambah utuh di kartu Tambah',
  slide.indexOf('id="afSlideTautan"') > slide.indexOf('<h3>Tambah Slide Instagram</h3>')
  && slide.indexOf('id="afSlideTautan"') < slide.indexOf('<h3>Daftar Slide, Preview')
  && slide.includes('id="afSlideJudul"') && slide.includes('id="afSlideTanggal"')
  && slide.includes('onclick="afTambahSlideLogin()"'));
cek('daftar/preview/caption/aksi utuh di kartu Daftar',
  slide.includes('${daftar.length ? baris :')
  && slide.includes('Ambil ulang preview') && slide.includes('afSlideCaption-')
  && slide.includes('afGeserSlideLogin') && slide.includes('afToggleSlideLogin')
  && slide.includes('afHapusSlideLogin'));
cek('judul kartu slide tunggal lama hilang',
  !slide.includes('<h3>Slide Login — Instagram Bapas</h3>'));

console.log('== Submenu lain + aturan tetap ==');
cek('Komunikasi/Dokumen/Catatan tetap section terpisah',
  app.includes('<h3>Status Pengingat WhatsApp</h3>')
  && app.includes('<h3>Token Perangkat WhatsApp</h3>')
  && app.includes('<h3>Konsep Surat Perintah Google Docs</h3>')
  && app.includes('<h3>Riwayat Konsep Surat Perintah</h3>')
  && app.includes('<h3>Riwayat Perubahan Token</h3>'));
cek('ringkasan status submenu + draft DOM tetap',
  app.includes("afTulisRingkas('afRingkasAi'")
  && app.includes("afTulisRingkas('afRingkasLogin'")
  && app.includes('pnl.hidden = !tampil'));
cek('overflow v3.32 tetap (input panjang + anywhere)',
  app.includes('<input class="admin-input-panjang" id="afAiGoogleKey"')
  && css.includes('.admin-panel .admin-input-panjang{display:block;width:100%')
  && css.includes('overflow-wrap:anywhere'));
cek('hak Admin TU/Kepala tidak berubah (AI+login khusus kelola)',
  app.includes("const kartuAi = kelola ?")
  && app.includes("const kartuSlideLogin = kelola ?")
  && app.includes("!['ai', 'tampilan-login'].includes(id)"));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log(`\nv3.33: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
