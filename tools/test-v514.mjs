// v5.14 — Tombol Aksi Tugas Saya pill teks biasa
// (Fayhsa 31 Des 2026 15:41 WIB): menu daftar pill
// polos tanpa lingkaran/ikon kipas; isi aksi per
// tahap tidak berubah.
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
cek('APP_VERSION v5.14', app.includes("APP_VERSION = 'v5.27'"));
cek('aksiTugasHTML memakai mode pill',
  app.includes("'kiri', 'pill') + ttd; // v5.14"));
cek('tombol Aksi pill berpanah bawah',
  app.includes("pill ? '▾'") && app.includes('aksi-pill-tombol-v514'));
cek('menu pill teks polos tanpa lingkaran/ikon',
  app.includes("fan.mode === 'pill'")
  && app.includes("b.className = 'aksi-pill-item-v514'")
  && app.includes('b.textContent = it.label;'));
const cabangPill = app.slice(app.indexOf("if (fan.mode === 'pill')"),
  app.indexOf('// v4.16 — HP sempit'));
cek('cabang pill tanpa fan-lingkaran/fanIkon',
  !cabangPill.includes('fan-lingkaran') && !cabangPill.includes('fanIkon'));
cek('pill emas langkah berikutnya + nonaktif redup',
  cabangPill.includes("it.emas ? ' emas' : ''")
  && cabangPill.includes('b.disabled = true'));
cek('keyboard Esc/panah/Home/End di menu pill',
  cabangPill.includes("e.key === 'Escape'")
  && cabangPill.includes("e.key === 'ArrowDown'")
  && cabangPill.includes("e.key === 'Home'"));
cek('CSS pill desktop + lembar bawah HP',
  css.includes('.aksi-pill-item-v514{')
  && css.includes('border-radius:999px')
  && css.includes('@media(max-width:640px)')
  && css.includes('.aksi-pill-menu-v514{position:relative'));
cek('Klien Bimbingan tetap kipas kanan',
  app.includes("'Aksi klien bimbingan ' + (k.nama || ''), 'kanan')"));

// Simulasi aksiTugasHTML: isi per tahap tidak berubah.
const awal = app.indexOf('function tugasSelesaiDetailLangsungV519(t) {');
const akhir = app.indexOf('\nfunction renderTugasSayaTable()', awal);
const buat = new Function('fanAksiHTMLV408', 'esc',
  app.slice(awal, akhir) + '\nreturn aksiTugasHTML;');
let tertangkap = [], modeTertangkap = null;
const mentah = buat((id, items, label, arah, mode) => {
  tertangkap = items; modeTertangkap = mode; return '';
}, x => String(x));
const aksi = t => { mentah(t); return tertangkap.map(i => i.label); };
const dasar = { id: 1, klien_id: 2, kedudukan_id: 3, litmas_id: 4,
  status: 'DIPROSES', jenis_tugas: 'Laksanakan Litmas PB',
  klien_nama: 'Contoh',
  sprint_rencana: { keperluan_sprint: [{ terbit: { nomor: 'X/1' } }] } };
const final = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
    status: 'MENUNGGU' } } });
cek('final bernomor: Kirim Srikandi + Detail, mode pill',
  final.join('|') === 'Kirim Srikandi|Detail' && modeTertangkap === 'pill',
  final.join('|') + ' mode=' + modeTertangkap);
const awalT = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'PELAKSANAAN' } });
cek('tahap awal: sprint + bukti + asesmen + detail',
  awalT.includes('Lihat Surat Perintah')
  && awalT.includes('Unggah Bukti Pelaksanaan')
  && awalT.includes('Asesmen') && awalT.includes('Detail'),
  awalT.join('|'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
