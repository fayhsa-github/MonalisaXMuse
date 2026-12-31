// v4.49 — Paket 2 audit UI/UX: badge tunggal per baris/kartu.
// Kategori/risiko/penanda/hitungan jadi teks meta kecil,
// badge pill hanya status utama (+ peringatan tenggat).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.15'"));

// --- CSS meta-penanda: teks kecil token AA, tanpa pill ---
const blok = css.slice(css.indexOf('/* v4.49 — Paket 2 audit'));
cek('blok v4.49 ada di akhir CSS', blok.length > 400);
cek('.meta-penanda fs-12 semibold muted tanpa latar/radius pill',
  blok.includes('.meta-penanda{display:inline-flex')
  && blok.includes('font-size:var(--fs-12)')
  && blok.includes('color:var(--muted)')
  && !/\.meta-penanda\{[^}]*background/.test(blok)
  && !/\.meta-penanda\{[^}]*border-radius:999px/.test(blok));
for (const [kelas, token] of [['ok', '--emerald-text'], ['warn', '--amber-text'],
  ['danger', '--red-text'], ['info', '--sky-text'],
  ['violet', '--violet-text'], ['gold', '--gold-text']])
  cek(`.meta-penanda.${kelas} warna ${token}`,
    blok.includes(`.meta-penanda.${kelas}{color:var(${token})}`));

// --- Helper sekunder jadi meta, informasi utuh ---
cek('kategori Anak/Dewasa teks meta, bukan badge',
  app.includes("'<span class=\"meta-penanda violet\">Anak</span>'")
  && app.includes("'<span class=\"meta-penanda info\">Dewasa</span>'")
  && !app.includes("'<span class=\"badge violet\">Anak</span>'"));
cek('risiko teks meta berwarna tingkatnya',
  app.includes('meta-penanda danger">Risiko Tinggi')
  && app.includes('meta-penanda warn">Risiko Sedang')
  && app.includes('meta-penanda ok">Risiko Rendah')
  && app.includes('meta-penanda">Risiko Belum dinilai'));
cek('residivis R + Aktif lagi teks meta, title utuh',
  app.includes('meta-penanda danger" title="Residivis (data)')
  && app.includes('meta-penanda warn" title="Pernah berakhir lalu aktif lagi'));
cek('Data Belum Lengkap teks meta warn, title kurang utuh',
  app.includes('meta-penanda warn" title="${esc(LABEL_DATA_ANAK_BELUM_LENGKAP_V395'));
cek('Bebas Murni teks meta sesudah badge Berakhir',
  app.includes('meta-penanda" title="Bebas Murni'));
cek('tenggat normal/tanpa tenggat meta, lewat/hari ini tetap badge',
  app.includes('meta-penanda">Tanpa tenggat')
  && app.includes('badge danger">Lewat ${-d} hari')
  && app.includes('badge danger">Tenggat hari ini'));

// --- Permukaan terpadat audit ---
cek('Registrasi: data kurang anak satu baris meta, bukan badge per item',
  app.includes('meta-penanda warn anak-kurang-v442')
  && !app.includes('badge warn anak-kurang-v442'));
cek('Litmas: hitungan kategori + kelengkapan + historis meta, progres badge utama',
  app.includes('meta-penanda info">Dewasa ${LITMAS_PERKAT.Dewasa')
  && app.includes("meta-penanda ${l.kelengkapan === 'Lengkap' ? 'ok' : 'danger'}")
  && app.includes('meta-penanda">Litmas historis')
  && app.includes("badge ${l.progres_litmas_label === 'Alur Selesai' ? '' : 'info'}"));
cek('Litmas: anev daftar meta, detail tetap badge anev',
  app.includes('anevMetaHTML(l.anev_status')
  && app.includes('function anevMetaHTML(status, dianggapLulus)')
  && app.includes('anevBadge(l.anev_status'));
cek('Tugas Saya: ad-hoc + wajib lapor meta, status tugas badge utama',
  app.includes('meta-penanda">Ad-hoc')
  && app.includes('meta-penanda warn">${esc(t.wajib_lapor_jatuh_tempo.label)}')
  && app.includes('function tugasBadgeHTML(t)'));
cek('Klien Bimbingan: hitungan toolbar satu baris meta',
  app.includes('${rows.length} klien aktif • ${jatuh} wajib lapor jatuh tempo • ${h7} H-7 pengakhiran'));
cek('Daftar Klien: badge keaktifan dobel di nama hilang, kolom Keaktifan utama',
  !app.includes("k.keaktifan === 'aktif' ? '<span class=\"badge\">' + esc(k.keaktifan_label")
  && app.includes('<td>${keaktifanBadge(k)}</td>'));
cek('Profil 360: periode meta, keaktifan badge utama',
  app.includes('meta-penanda">${ico(\'cal\', 14)} Periode')
  && app.includes('info-chips p360-status">${keaktifanBadge(k)}'));
cek('tidak ada class chip pill tersisa di app.js',
  !app.includes('class="chip') && !app.includes("class=\"chip${"));
cek('detail tugas chip jadi meta-penanda',
  !app.includes('class="detail-chip-v405'));

// --- Yang dilarang disentuh tetap utuh ---
cek('login tidak berubah (logo v4.47 + token lama)',
  css.includes('html[data-tema="terang"] .auth-v8 .kartu .logo-asli{filter:brightness(0)')
  && css.includes('.auth-v8{--muted:#5D6F8A; --faint:#8598B3; --gold-text:#8A6D10}'));
cek('dokumen/cetak A4 tidak berubah',
  css.includes('.print-table{width:100%;border-collapse:collapse;font-size:12.5px'));
cek('badge status utama tetap pill token status',
  css.includes('.badge{display:inline-flex')
  && css.includes('.badge.warn{background:var(--amber-soft)'));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
