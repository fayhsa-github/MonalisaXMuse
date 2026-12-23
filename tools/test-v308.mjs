// Uji v3.08 — tab adaptif konsisten penuh + pastel + ikon
// (Fayhsa 23 Des 2026 12:47 WIB: tab lain konsisten seperti
// Profil Klien, transisi lebih halus, warna pastel
// disesuaikan, tambah ikonnya). Semua permukaan bertab
// berikon + HP ikon/label aktif saja; klik tab panel saja
// (v3.06); sidebar/login/kop/kategori asesmen tidak berubah.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v308.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const hitung = (s, re) => (s.match(re) || []).length;
const blok = css.slice(css.indexOf('v3.08 — tab adaptif konsisten penuh'),
  css.indexOf('v3.23 — tema warna') > 0 ? css.indexOf('v3.23 — tema warna') : undefined); // v3.23 tema menyeluruh sesudahnya

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.08 satu sumber',
  app.includes("const APP_VERSION = 'v3.23';")
  && hitung(app, /const APP_VERSION =/g) === 1);
cek('definisi v3.08 sesudah v3.07 + aturan hidup',
  arsip.indexOf('## Definisi v3.08') > arsip.indexOf('## Definisi v3.07')
  && agents.includes('Tab menu adaptif konsisten penuh + pastel + ikon'));

console.log('== Ikon di semua tab ==');
cek('helper ikon tab satu gaya + ikon baru camera/history/pin',
  app.includes('const tabIkonHTML = ikon =>')
  && app.includes('class="tab-ikon"')
  && app.includes('camera:') && app.includes('history:') && app.includes('pin:'));
cek('Profil 360 ikon + label/hitungan kelas generik',
  app.includes('class="tab-ikon p360-tab-ikon"')
  && app.includes('class="tab-label p360-tab-label"')
  && app.includes('class="tab-count p360-tab-hitung"'));
cek('modal-tab berikon dari pemanggil (Langkah/Asesmen/Litmas/Penjamin/Identitas)',
  app.includes('tabs.map(([id, label, ikon])')
  && app.includes('${tabIkonHTML(ikon)}<span class="tab-label">${label}</span>')
  && app.includes("'1. Bukti', 'camera'") && app.includes("'RRI', 'shield'")
  && app.includes("'Anev & Diskusi', 'chat'") && app.includes("'Alamat & Kontak', 'pin'"));
cek('Referensi ikon per kelompok data + aria/title',
  app.includes('const REF_IKON = {')
  && app.includes("'tindak-pidana': 'gavel'")
  && app.includes('${tabIkonHTML(REF_IKON[key])}'));
cek('Sidang TPP + Anev + Fungsi berikon + aria/title',
  app.includes("${tabIkonHTML('users')}<span class=\"tab-label\">Antrean</span>")
  && app.includes("${tabIkonHTML('cal')}<span class=\"tab-label\">Jadwal &amp; Hasil</span>")
  && app.includes("menungguPemeriksa: 'clock'")
  && app.includes('/TPP/.test(f.kode)'));
cek('Wizard Registrasi ikon langkah di titik langkah',
  app.includes("const ikon = ['user', 'users', 'clipboard']")
  && app.includes('ico(ikon[i], 15)'));
cek('enam wadah tab-adaptif tetap (tidak ada permukaan tertinggal)',
  hitung(app, /tab-adaptif/g) === 6, hitung(app, /tab-adaptif/g));
cek('handler tab asli tidak berubah (panel saja v3.06)',
  app.includes("onclick=\"setProfileTab('${t}')\"")
  && app.includes('onclick="modalTab(this,\'${id}\')"')
  && app.includes('await renderSidang(v, tab, true)'));

console.log('== Pastel + transisi halus + adaptif HP ==');
cek('blok v3.08 sesudah v3.07 di akhir style.css',
  blok.length > 1800
  && css.indexOf('v3.08 — tab adaptif konsisten penuh') > css.indexOf('v3.07 — tab menu adaptif'));
cek('pastel navy-emas: wadah/hover/aktif/hitungan',
  blok.includes('--tab-pastel-bg:#EDF2F9')
  && blok.includes('--tab-pastel-hover:#DFEAF7')
  && blok.includes('--tab-pastel-aktif:#CFE1F5')
  && blok.includes('box-shadow:inset 0 -3px 0 var(--gold)')
  && blok.includes('background:#F7EFD2'));
cek('tab aktif pastel berteks navy kontras jelas (bukan navy pekat)',
  blok.includes('.tab-adaptif button.active{color:var(--navy);')
  && !blok.includes('button.active{color:#fff'));
cek('transisi satu kurva lembut lebih halus + panel masuk',
  hitung(blok, /cubic-bezier\(\.22,1,\.36,1\)/g) >= 5
  && blok.includes('.38s cubic-bezier(.22,1,.36,1)')
  && blok.includes('.tab-panel-masuk{animation:fadeIn .3s cubic-bezier(.22,1,.36,1)}'));
cek('HP SEMUA tab ikon + label/hitungan aktif saja melebar',
  blok.includes('.tab-adaptif button:not(.active) .tab-label{max-width:0;opacity:0}')
  && blok.includes('.tab-adaptif button:not(.active) .tab-count{')
  && blok.includes('.tab-adaptif button.active{gap:7px;padding:9px 14px}'));
cek('tab aktif digulir terlihat halus, hormati reduced-motion',
  app.includes('function tabAdaptifKeAktif(btn)')
  && app.includes("behavior: tenang ? 'auto' : 'smooth'")
  && hitung(app, /tabAdaptifKeAktif\(/g) >= 5
  && blok.includes('@media(prefers-reduced-motion:reduce)'));
cek('gelap pastel navy dalam + cetak tanpa wadah tab',
  blok.includes('html[data-tema="gelap"] .tab-adaptif{--tab-pastel-bg:#12263F;')
  && blok.includes('@media print')
  && blok.includes('.tab-adaptif{display:none!important}'));
cek('login + sidebar + kop tidak disentuh blok v3.08',
  !blok.includes('.auth-v8') && !blok.includes('.sidebar')
  && !blok.includes('Sapphire') && !blok.includes('Rubellite'));
cek('jarak field v3.06 tetap (token utuh)',
  css.includes('--jarak-field:14px'));

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
