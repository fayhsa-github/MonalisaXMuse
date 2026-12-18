// Uji v1.80 — Profil Klien 360 bersih + risiko peserta Sidang TPP
// (screenshot Fayhsa 16 Des 2026 malam + tambahan bertahap):
// PK tampil dari tugas/penulis/alur/klien, nomor standar tampil,
// Buku Registrasi/No. urut + Langkah Penerimaan SLA + Jenis
// penyerahan/Lokasi serah terima + Checklist Verifikasi Surat
// tidak tampil, Periode + Program & Pembimbingan hanya Sedang
// Dibimbing, risiko dipilih saat daftar Sidang TPP tersimpan +
// badge Profil, kedudukan Litmas berlabel progres Litmas bukan
// Aktif, pengakhiran satu pintu (v1.95), Tugas PK terkait
// berlabel progres Litmas bukan Selesai sebelum final Srikandi.
// Tanpa Playwright: statis + unit helper asli + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v180.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.04';"));
cek('definisi v1.80 di AGENTS.md sesudah v1.79, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.80') > agents.indexOf('## Definisi v1.79')
  && agents.indexOf('## Definisi v1.80') < agents.indexOf('## Sebelum push'));

console.log('== Statis + unit: animasi loading tiap klik menu ==');
const css180 = readFileSync('public/style.css', 'utf8');
cek('show() pembungkus overlay, isi lama jadi showIsi satu kali',
  (app.match(/async function show\(view, arg, opts\) \{/g) || []).length === 1
  && (app.match(/async function showIsi\(view, arg, opts\) \{/g) || []).length === 1
  && app.includes('return await showIsi(view, arg, opts);'));
cek('overlay hanya klik menu/pindah menu, login + sesudah loading awal',
  app.includes('const sesi = (ME && LOADING_HIDDEN && (klikMenu || view !== CUR_VIEW))')
  && app.includes("onclick=\"show('${k}', undefined, {menu:true})\""));
cek('overlay hilang di finally (konten siap/gagal), durasi min + maks',
  app.includes('finally { if (sesi) selesaiLoadingMenu(sesi); }')
  && app.includes('const MENU_LOADING_MIN_MS = 2000, MENU_LOADING_MAKS_MS = 8000;'));
cek('kartu overlay sama seperti skeleton dashboard',
  // v1.81: satu sumber skeleton(3, true) — kartu particle +
  // skeleton di bawahnya, markup MONALISA/progress cukup sekali.
  app.includes("ov.innerHTML = skeleton(3, true, jenis || 'umum');") // v2.04 berjenis section menu
  && app.includes("kartuOverlay ? ' menu-loading-kartu' : ''")
  && (app.match(/<b>MONALISA<\/b><p>Memuat data…<\/p>/g) || []).length === 1
  && (app.match(/class="loading-progress"/g) || []).length === 1);
cek('particle hanya kartu overlay saat tampil (tidak dobel skeleton)',
  app.includes("document.querySelector('#menuLoading.tampil .loading-logo-mark')"));
cek('sesi berakhir menyembunyikan overlay menu',
  app.includes('sembunyikanLoadingMenu(menuLoadingSeq); // v1.80'));
cek('CSS overlay tidak menghalangi, di bawah modal, cetak disembunyikan',
  // v1.81: posisi pindah dari tengah layar (inset:0 + place-items
  // center) ke atas area konten seperti skeleton dashboard.
  css180.includes('#menuLoading{position:fixed;top:70px;left:228px;bottom:0;') // v2.04 sehalaman konten
  && !css180.includes('#menuLoading{position:fixed;inset:0')
  && css180.includes('pointer-events:none;')
  && css180.includes('transition:opacity .18s ease,visibility .18s}')
  && css180.includes('#menuLoading{display:none!important}'));
cek('reduced-motion: CSS tanpa transisi + JS tanpa durasi minimum',
  css180.includes('#menuLoading{transition:none}')
  && app.includes("window.matchMedia('(prefers-reduced-motion: reduce)').matches\n    ? 0 : MENU_LOADING_MIN_MS"));
cek('definisi loading menu tercatat di AGENTS v1.80',
  agents.includes('**Animasi loading tiap klik menu**'));
{
  // Unit helper asli dengan DOM/waktu stub (tanpa Playwright).
  // v1.81: tampilkanLoadingMenu memakai skeleton() asli.
  const seg = app.slice(app.indexOf('function skeleton('),
      app.indexOf('// v1.62 — particle portrait logo loading'))
    + app.slice(app.indexOf('const MENU_LOADING_MIN_MS'),
      app.indexOf('// v1.60 — animasi logo brand loading/login'));
  let reduced = false;
  const timers = [];
  const elemen = {};
  const buatEl = () => {
    const kelas = new Set();
    return { id: '', innerHTML: '', attrs: {},
      classList: { add: c => kelas.add(c), remove: c => kelas.delete(c), contains: c => kelas.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; } };
  };
  const docStub = {
    getElementById: id => elemen[id] || null,
    createElement: () => buatEl(),
    body: { appendChild: el => { elemen[el.id] = el; } },
  };
  const api180 = new Function('document', 'window', 'requestAnimationFrame', 'setTimeout', 'pasangParticleLogo',
    seg + '\nreturn { tampilkanLoadingMenu, sembunyikanLoadingMenu, selesaiLoadingMenu };')(
    docStub, { matchMedia: () => ({ matches: reduced }) },
    fn => fn(), (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, () => {});
  const s1 = api180.tampilkanLoadingMenu();
  const ov = elemen.menuLoading;
  cek('unit: tampil = kartu MONALISA + progress + kelas tampil',
    ov.classList.contains('tampil') && ov.innerHTML.includes('<b>MONALISA</b>')
    && ov.innerHTML.includes('Memuat data…') && ov.innerHTML.includes('loading-progress')
    && ov.attrs.role === 'status');
  cek('unit: failsafe maks 8 detik terjadwal', timers.some(x => x.ms === 8000));
  const s2 = api180.tampilkanLoadingMenu(); // klik menu beruntun
  api180.sembunyikanLoadingMenu(s1.seq);
  cek('unit: token lama tidak menyembunyikan overlay navigasi baru',
    ov.classList.contains('tampil'));
  // konten siap seketika -> tunggu sisa durasi minimum
  api180.selesaiLoadingMenu(s2);
  const tunda = timers[timers.length - 1];
  cek('unit: selesai cepat ditunda sampai durasi minimum 2000ms (v2.03, sebelumnya 300ms)',
    tunda.ms > 1900 && tunda.ms <= 2000 && ov.classList.contains('tampil'), tunda.ms);
  tunda.fn();
  cek('unit: sesudah minimum overlay hilang', !ov.classList.contains('tampil'));
  reduced = true;
  const s3 = api180.tampilkanLoadingMenu();
  api180.selesaiLoadingMenu(s3);
  cek('unit: reduced-motion langsung hilang tanpa minimum',
    !ov.classList.contains('tampil'));
}

console.log('== Statis: tampilan bersih Profil 360 ==');
const segProfil = app.slice(app.indexOf('function renderProfile()'),
  app.indexOf('function penjaminLitmasKosong'));
const segTab = app.slice(app.indexOf('function tabBodyHTML(k, ks, ksPct)'),
  app.indexOf('function kedudukanSectionHTML') > 0 ? app.indexOf('/* ---------- v1.59') : app.length);
cek('header Profil tanpa Buku Registrasi/No. urut, PK dari pk_nama server',
  !segProfil.includes('Buku Registrasi:') && !segProfil.includes('No. urut')
  && segProfil.includes("PK: <b style=\"color:var(--ink)\">${esc(k.pk_nama || '-')}</b>"));
cek('chip Periode header hanya klien aktif',
  segProfil.includes("k.keaktifan === 'aktif' ? ` <span class=\"chip\">${programLabel(k.jenis_program)}</span><span class=\"chip\">Periode")); // v1.96 chip Program+Periode satu gerbang aktif
cek('Langkah Penerimaan SLA hilang dari UI',
  !app.includes('Langkah Penerimaan') && !app.includes('SLA 15/20'));
cek('Jenis penyerahan + Lokasi serah terima tidak ditampilkan di Profil/cetak',
  !app.includes('<dt>Jenis penyerahan</dt>') && !app.includes('<dt>Lokasi serah terima</dt>')
  && !app.includes("baris('Jenis Penyerahan'"));
cek('isian wizard Jenis penyerahan/Lokasi tetap ada (data tetap dicatat)',
  app.includes('id="wJenisPenyerahan"') && app.includes('id="wLokasiSerah"'));
cek('Program & Pembimbingan Profil hanya klien aktif',
  app.includes("const program = k.keaktifan === 'aktif' ? [")); // v1.96 blok program clean satu gerbang aktif
cek('Checklist Verifikasi Surat tidak tampil di mana pun',
  !app.includes('Checklist Verifikasi Surat') && !app.includes('checklistSectionHTML')
  && !app.includes('regChecklistHTML'));
const segKed = app.slice(app.indexOf('function kedudukanSectionHTML(k)'),
  app.indexOf('/* ---------- v1.34: Ubah Assign Layanan'));
cek('keterangan Riwayat Kedudukan Hukum dihapus',
  !segKed.includes('Layanan baru lewat wizard Registrasi'));
cek('pengakhiran satu pintu v1.95: tanpa tombol kedudukan terpisah',
  !segKed.includes('openTutupKedudukanModal') && !app.includes('Akhiri Kedudukan')
  && app.includes('>Akhiri Pembimbingan</button>'));
cek('kedudukan Litmas berlabel progres server, bukan Aktif',
  app.includes('x.status_label_turunan') && srv.includes('function labelProgresLitmasV180(l)')
  && srv.includes('status_label_turunan:'));
cek('Tugas PK terkait berlabel progres Litmas',
  app.includes('t.progres_litmas_label') && srv.includes('progres_litmas_label: progresTugas'));
cek('kedua modal Daftarkan Peserta ada pilihan Tingkat risiko + submit',
  app.includes('id="ajkRisiko"') && app.includes('id="dsRisiko"')
  && app.includes("tingkat_risiko: $('#ajkRisiko').value || null")
  && app.includes("tingkat_risiko: $('#dsRisiko').value || null")
  && app.includes('klien_asesmen_risiko'));
cek('badge risiko peserta di detail sidang',
  app.includes('it.tingkat_risiko ? \'<br>\' + risikoBadge(it.tingkat_risiko)'));
cek('kolom tingkat_risiko di schema + migrasi v1.80 idempoten',
  schema.includes('tingkat_risiko TEXT CHECK')
  && srv.includes('function migrateV180()') && srv.includes('migrateV180();'));
cek('tombol Cetak Kartu Pembimbingan existing tidak dihapus (dokumen cetak Orientasi antrean nanti)',
  app.includes('cetakKartuPembimbingan') && app.includes('Cetak Kartu Pembimbingan'));
console.log('== Statis: Bukti Pelaksanaan PK bersih ==');
cek('tanpa tulisan baca-saja/arahan unggah/tombol Ke Tugas Saya',
  !app.includes('Bukti dari Tugas Saya, tampil baca-saja di sini')
  && !app.includes('Unggah dari <b>Tugas Saya')
  && !app.includes('Ke Tugas Saya → Langkah Tugas')
  && !app.includes('Unggah bukti hanya dari Tugas Saya')
  && !app.includes('unggah dari Tugas Saya')
  && !app.includes('Bukti Pelaksanaan (baca-saja)'));
const segBukti = app.slice(app.indexOf('function buktiPelaksanaanBacaSajaHTML(l)'),
  app.indexOf('function litmasPelaksanaanFormHTML(l)'));
cek('detail bukti: label jenis + Unduh, tanpa nama file mentah',
  segBukti.includes("baris('Foto pelaksanaan tugas', pel.foto)")
  && segBukti.includes("baris('Surat tugas', pel.surat_srikandi")
  && segBukti.includes("baris('Laporan Litmas draft', pel.laporan_draft")
  && segBukti.includes("tombolPreviewHTML(dok.download_url, 'Unduh'") && !segBukti.includes('nama_asli')); // v1.84 preview dulu
cek('Profil tab Litmas bukti tanpa nama file; tab Dokumen jenis bukti tanpa nama mentah',
  app.includes("Bukti pelaksanaan: foto ${l.pelaksanaan.foto ? '✓' : 'belum ada'}")
  && !app.includes('nama_asli')); // v1.84 nama mentah hilang dari semua permukaan
cek('Alur timeline bukti + Langkah Tugas + tab Anev tanpa nama file mentah',
  !app.includes('b.dokumen_nama') && !app.includes('pel.foto.nama_asli')
  && !app.includes('pel.surat_srikandi.nama_asli')
  && !app.includes('laporan_draft.nama_asli'));
cek('server nama unduhan rapi tiga jenis bukti + checklist tanpa nama mentah',
  srv.includes('function namaUnduhanDokumenV180(d)')
  && srv.includes("'Foto Pelaksanaan Tugas'") && srv.includes("'Surat Tugas'")
  && srv.includes("'Laporan Litmas Draft'")
  && srv.includes('res.download(berkasUnduh, namaUnduhanDokumenV180(d))')
  && !srv.includes('keterangan: foto ? foto.nama_asli'));
const segMonitoring = app.slice(app.indexOf('async function renderMonitoring(v)'),
  app.indexOf('async function renderAlurDetail'));
cek('header Monitoring tanpa tombol Antrean Sidang TPP, Muat ulang tetap',
  !segMonitoring.includes('Antrean Sidang TPP →')
  && segMonitoring.includes('↻ Muat ulang'));
const segMulai = app.slice(app.indexOf('function openMulaiTugasModal(id)'),
  app.indexOf('async function submitMulaiTugas'));
cek('modal Mulai: tanggal kosong diisi PK, wajib, tidak otomatis hari ini',
  segMulai.includes('<input id="mRencanaPelaksanaan" type="date" min="${hariIniLokalISO()}" required>')
  && !segMulai.includes('value="${hariIniLokalISO()}"')
  && app.includes("if (!rencana) { toast('Pilih rencana tanggal pelaksanaan dulu.', 'err'); return; }")
  && srv.includes('Rencana tanggal pelaksanaan wajib dipilih saat Mulai tugas Litmas.'));
cek('checklist + field sudah ada: tombol Unduh, tanpa nama file mentah',
  srv.includes("unduh_url: foto ? '/api/dokumen/' + foto.id + '/download' : null")
  && srv.includes("unduh_url: surat ? '/api/dokumen/' + surat.id + '/download' : null")
  && srv.includes("unduh_url: draft ? '/api/dokumen/' + draft.id + '/download' : null")
  && app.includes('tombolPreviewHTML(c.unduh_url') // v1.84 preview dulu
  && app.includes("sudah ada ✓ ${tombolPreviewHTML(pel.foto.download_url")
  && app.includes("sudah ada ✓ ${tombolPreviewHTML(pel.surat_srikandi.download_url")); // v1.84 preview dulu
cek('detail Litmas tanpa blok Bukti Pelaksanaan; Alur tetap',
  (app.match(/buktiPelaksanaanBacaSajaHTML\(l\)/g) || []).length === 1 // definisi saja
  && app.includes('buktiPelaksanaanBacaSajaHTML({ pk_id: a.pk_id, pelaksanaan: a.pelaksanaan })'));
// Fayhsa 16 Des 2026 malam (screenshot Catat Pelaksanaan): tab Bukti
// baca-saja "berarti ini juga gak usah dong", lalu tombol Catat
// Pelaksanaan Litmas sekalian dihilangkan di semua permukaan —
// modal + handler yatim dibersihkan, endpoint simpan pelaksanaan
// server tetap utuh (jalur lain/Tugas Saya tidak putus).
cek('tombol Catat Pelaksanaan Litmas tidak tampil di permukaan mana pun',
  !app.includes('>Catat Pelaksanaan</button>')
  && !app.includes('>Catat Pelaksanaan Litmas</button>')
  && !app.includes('Catat Pelaksanaan Litmas'));
cek('modal/handler Catat Pelaksanaan yatim bersih, tanpa tab Bukti/nama mentah',
  !app.includes('openLitmasModal') && !app.includes('openLitmasEditModal')
  && !app.includes('litmasPelaksanaanFormHTML') && !app.includes('submitLitmasPelaksanaan')
  && !app.includes('mLitPel') && !app.includes('tabPelBukti') && !app.includes('tabPelHasil')
  && !app.includes('Ke Tugas Saya → Langkah Tugas')
  && !app.includes('Bukti lengkap lanjut draft'));
cek('endpoint simpan pelaksanaan server tetap; Catat Pelaksanaan Pendampingan tetap',
  srv.includes("app.put('/api/litmas/:id', requireAuth, (req, res) => ubahLitmas(req, res, 'pelaksanaan'))")
  && app.includes('<h3>Catat Pelaksanaan</h3>')
  && app.includes('submitPendampinganHasil'));
const segDetailLit = app.slice(app.indexOf('async function openLitmasDetail(id)'),
  app.indexOf('/* ---------- Pendampingan v1.29'));
cek('Penggalian & Riwayat: Hasil Penggalian tetap, Riwayat Revisi teknis hilang',
  segDetailLit.includes("['tabLitRiwayat', 'Penggalian & Riwayat']")
  && segDetailLit.includes('<h3 style="margin-top:0">Hasil Penggalian Data</h3>')
  && segDetailLit.includes('penggalian_penjamin') && segDetailLit.includes('penggalian_masyarakat')
  && segDetailLit.includes('penggalian_pemerintah') && segDetailLit.includes('penggalian_lain')
  && !segDetailLit.includes('Riwayat Revisi') && !app.includes('Riwayat Revisi (living document)')
  && !segDetailLit.includes('revisi.map') && !segDetailLit.includes('diubah oleh'));
cek('detail Litmas tanpa nama file mentah di permukaan terkait',
  !segDetailLit.includes('nama_asli') && !segDetailLit.includes('dokumen_nama'));
// Fayhsa 16 Des 2026 malam: modal Detail Tugas tanpa tombol
// (kecuali close × bawaan modal + Unduh checklist); aksi tugas
// tetap lewat tombol di tabel Tugas Saya.
const segDetailTugas = app.slice(app.indexOf('function openDetailTugasModal(id)'),
  app.indexOf('async function tugasSetStatus'));
const segChecklist = app.slice(app.indexOf('function checklistTugasHTML(t)'),
  app.indexOf('// v1.76 — Tugas Saya bentuk TABEL'));
const segAksiTabel = app.slice(app.indexOf('function aksiTugasHTML(t)'),
  app.indexOf('function renderTugasSayaTable()'));
cek('Detail Tugas tanpa tombol apa pun (footer kosong, tanpa sprint/Profil/Alur/Langkah/Mulai)',
  !segDetailTugas.includes('<button') && !segDetailTugas.includes('sprintButtonsHTML')
  && !segDetailTugas.includes('openLangkahTugasModal') && !segDetailTugas.includes('openMulaiTugasModal')
  && !segDetailTugas.includes("show('profil'") && !segDetailTugas.includes("show('alur'")
  && segDetailTugas.includes('checklistTugasHTML(t)'));
cek('checklist Detail Tugas: tombol Unduh, tanpa nama file mentah',
  segChecklist.includes('tombolPreviewHTML(c.unduh_url')
  && segChecklist.includes("'⬇ Unduh'") // v1.84 preview dulu
  && !segChecklist.includes('nama_asli') && !segDetailTugas.includes('nama_asli'));
cek('aksi tugas tetap di tabel Tugas Saya (Mulai/Unggah/Detail/sprint)',
  segAksiTabel.includes('openMulaiTugasModal') && segAksiTabel.includes('openLangkahTugasModal')
  && segAksiTabel.includes('openDetailTugasModal') && segAksiTabel.includes('sprintButtonsHTML'));
cek('draft aktif tanpa nama file; revisi kembali anev sama tercatat',
  app.includes('Laporan Litmas draft: <b>versi')
  && !app.includes('File aktif:')
  && srv.includes('kembali ke pemeriksa yang sama: ${pemeriksa.nama}')
  && !srv.includes('diunggah oleh ${req.user.nama} (${req.file.originalname})'));
cek('Diskusi Anev draft cukup versi + Unduh laporan; timeline tanpa nama file',
  app.includes("tombolPreviewHTML(l.pelaksanaan.laporan_draft.download_url, '⬇ Unduh laporan'") // v1.84 preview dulu
  && !app.includes('Laporan Litmas draft aktif')
  && app.includes(".replace(/\\s*\\([^)]*\\.(?:pdf|docx?|jpe?g|png)\\)/gi, '')")
  && (srv.match(/menggantikan \(\?:file aktif\|draft\) sebelumnya/g) || []).length === 2);
cek('menu Buku Registrasi laporan tetap ada (data tidak dihapus)',
  app.includes('Buku Registrasi Klien Dewasa') && srv.includes('no_urut_buku'));

console.log('== Unit: noRegTampil + labelStatusKedudukan asli ==');
const potong = (awal, akhir) => app.slice(app.indexOf(awal), app.indexOf(akhir));
const unit = new Function(
  potong('const POLA_NOMOR_REGISTER_RESMI_UI', '// v1.22 — lencana CONTOH')
  + potong('function labelStatusKedudukan(k, x)', 'function kedudukanSectionHTML(k)')
  + '; return { noRegTampil, labelStatusKedudukan };')();
cek('standar di no_register_lama mengalahkan REG-',
  unit.noRegTampil({ no_registrasi: 'REG-2026-053490', no_register_lama: '0007/DW/XII/2026' }) === '0007/DW/XII/2026');
cek('standar di no_registrasi mengalahkan REG- di nomor lama',
  unit.noRegTampil({ no_registrasi: '0008/DW/XII/2026', no_register_lama: 'REG-2026-1' }) === '0008/DW/XII/2026');
cek('nomor lama tampil bila itu yang ada',
  unit.noRegTampil({ no_registrasi: 'REG-2026-9', no_register_lama: 'PB.123/2025' }) === 'PB.123/2025');
cek('hanya REG- terpetakan format standar tampilan (v1.83)',
  unit.noRegTampil({ no_registrasi: 'REG-2026-053490' }) === '53490/DW/I/2026');
cek('bentuk join klien_no_* sama',
  unit.noRegTampil({ klien_no_registrasi: 'REG-1', klien_no_register_lama: '0001/AN/I/2026' }) === '0001/AN/I/2026');
cek('kedudukan Litmas belum aktif = progres, bukan Aktif',
  unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
    { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: 'Anev' }) === 'Anev'
  && unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
    { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: 'Sidang TPP' }) === 'Sidang TPP');
cek('kedudukan pembimbingan klien aktif tetap Aktif; Selesai tetap Selesai',
  unit.labelStatusKedudukan({ keaktifan: 'aktif' }, { jenis: 'Pembimbingan', status: 'Aktif' }) === 'Aktif'
  && unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
    { jenis: 'Litmas PB', status: 'Selesai', status_label_turunan: 'Anev' }) === 'Selesai');

// ---------- server sandbox ----------
console.log('== Server sandbox: PK efektif + risiko peserta + progres ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v180-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 33180 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v180', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  h.id = h.body.user && h.body.user.id;
  h.nama = h.body.user && h.body.user.nama;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pklain180', password: 'uji12345', nama: 'PK Lain 180',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012180', jabatan_fungsional: 'PK_MUDA' });
  const pkLain = await login(sv.base, 'pklain180', 'uji12345');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'operator180', password: 'uji12345', nama: 'Operator TPP 180',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012181', jabatan_fungsional: 'PK_MUDA' });
  const operator = await login(sv.base, 'operator180', 'uji12345');
  cek('login admin + penulis + PK lain + operator', admin.ok && fay.ok && pkLain.ok && operator.ok);
  const fungsiRows = ((await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  await api(sv.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatKlien = (nama, noReg, noLama, pkId, risiko) => db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,asesmen_risiko,kode_buku,no_urut_buku)
     VALUES (?,'Dewasa',?,?,'PB',?,?,'DEWASA',8350)`).run(nama, noReg, noLama, pkId, risiko).lastInsertRowid;
  const buatLitmas = (klienId, no, pkId, status = 'Diproses') => db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,?,'Lapas Contoh 180','2026-12-10',?,'PB',?)`).run(klienId, no, status, pkId).lastInsertRowid;
  // A: pola screenshot — REG- mentah + standar di nomor lama, pk klien
  // kosong, penulis fay, tugas pkLain (tugas menang), kedudukan Litmas
  // Aktif, tugas tersimpan SELESAI padahal Litmas masih berjalan.
  const kA = buatKlien('Klien Contoh 180A', 'REG-2026-053490', '0007/DW/XII/2026', null, 'Rendah');
  const lA = buatLitmas(kA, '1801/Lit.PB/10/XII/2026', fay.id);
  const kedA = db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB',?,'Aktif')`).run(kA, fay.id).lastInsertRowid;
  db.prepare(`INSERT INTO alur_kasus (klien_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,?,'PB','PELAKSANAAN','BERJALAN',?)`).run(kA, kedA, lA, fay.id);
  db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','SELESAI')`).run(pkLain.id, kA, lA);
  // B: hanya penulis Litmas. C: hanya PK alur. D: PK klien.
  const kB = buatKlien('Klien Contoh 180B', 'REG-2026-180B', null, null, null);
  buatLitmas(kB, '1802/Lit.PB/10/XII/2026', fay.id);
  const kC = buatKlien('Klien Contoh 180C', 'REG-2026-180C', null, null, 'Sedang');
  const lC = buatLitmas(kC, '1803/Lit.PB/10/XII/2026', null);
  db.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,'PB','PELAKSANAAN','BERJALAN',?)`).run(kC, lC, operator.id);
  const kD = buatKlien('Klien Contoh 180D', 'REG-2026-180D', null, pkLain.id, null);
  db.close();

  const detA = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA}`)).json;
  cek('Profil A: PK tampil dari tugas tertaut (bukan -)',
    detA.pk_nama === 'PK Lain 180' && Number(detA.pk_id_efektif) === Number(pkLain.id),
    JSON.stringify({ pk: detA.pk_nama, id: detA.pk_id_efektif }));
  cek('Profil A: belum aktif bimbingan + risiko lama Rendah terbaca',
    detA.keaktifan === 'belum_aktif' && detA.asesmen_risiko === 'Rendah',
    JSON.stringify({ k: detA.keaktifan, r: detA.asesmen_risiko }));
  const kedDetA = (detA.kedudukan || [])[0] || {};
  cek('kedudukan Litmas A berlabel progres Pelaksanaan PK, bukan Aktif',
    kedDetA.status_label_turunan === 'Pelaksanaan PK', JSON.stringify(kedDetA).slice(0, 250));
  const tugasA = (detA.tugas || [])[0] || {};
  cek('Tugas PK terkait A berlabel Pelaksanaan PK, bukan Selesai (final belum upload)',
    tugasA.progres_litmas_label === 'Pelaksanaan PK' && tugasA.status_tampilan === 'Pelaksanaan PK',
    JSON.stringify(tugasA).slice(0, 250));
  // Bukti pelaksanaan A: tiga jenis + satu dokumen umum, nama
  // mentah khas supaya terbukti tidak ikut nama unduhan.
  const dbBukti = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatDok = (jenis, namaAsli, namaFile, mime) => {
    writeFileSync(path.join(dir, 'uploads', namaFile), 'isi-uji-180');
    return dbBukti.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,mime,uploaded_by,created_at)
      VALUES (?,?,?,?,?,?,?,'2026-12-16 10:00:00')`).run(kA, lA, jenis, namaAsli, namaFile, mime, fay.id).lastInsertRowid;
  };
  const dokFoto = buatDok('Foto Bukti Pelaksanaan', 'IMG_mentah_180.JPG', 'foto-180.jpg', 'image/jpeg');
  const dokSurat = buatDok('Surat Tugas Srikandi', 'scan-mentah-180.pdf', 'surat-180.pdf', 'application/pdf');
  const dokDraft = buatDok('Laporan Litmas Draft', 'draft-mentah-180.docx', 'draft-180.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  const dokUmum = buatDok('Dokumen Lain', 'umum-mentah-180.pdf', 'umum-180.pdf', 'application/pdf');
  dbBukti.close();
  const namaUnduhan = async (id) => {
    const r = await fetch(`${sv.base}/api/dokumen/${id}/download`, { headers: { Cookie: admin.cookie } });
    await r.text();
    return { status: r.status, cd: decodeURIComponent(r.headers.get('content-disposition') || '') };
  };
  const unduhFoto = await namaUnduhan(dokFoto);
  cek('unduh foto bernama Foto Pelaksanaan Tugas - nomor Litmas - tanggal.jpg',
    unduhFoto.status === 200
    && unduhFoto.cd.includes('Foto Pelaksanaan Tugas - 1801-Lit.PB-10-XII-2026 - 2026-12-16.jpg')
    && !unduhFoto.cd.includes('IMG_mentah'), unduhFoto.cd);
  const unduhSurat = await namaUnduhan(dokSurat);
  cek('unduh surat bernama Surat Tugas - nomor Litmas - tanggal.pdf',
    unduhSurat.cd.includes('Surat Tugas - 1801-Lit.PB-10-XII-2026 - 2026-12-16.pdf')
    && !unduhSurat.cd.includes('scan-mentah'), unduhSurat.cd);
  const unduhDraft = await namaUnduhan(dokDraft);
  cek('unduh draft bernama Laporan Litmas Draft - nomor Litmas - tanggal.docx',
    unduhDraft.cd.includes('Laporan Litmas Draft - 1801-Lit.PB-10-XII-2026 - 2026-12-16.docx')
    && !unduhDraft.cd.includes('draft-mentah'), unduhDraft.cd);
  const unduhUmum = await namaUnduhan(dokUmum);
  cek('dokumen umum nama unduhan rapi jenis+nomor+tanggal (v1.84, bukan nama mentah)',
    unduhUmum.cd.includes('Dokumen Lain - 1801-Lit.PB-10-XII-2026 - 2026-12-16.pdf')
    && !unduhUmum.cd.includes('umum-mentah'), unduhUmum.cd);
  const detLitA = (await api(sv.base, admin.cookie, 'GET', `/api/litmas/${lA}`)).json;
  const ceklisA = ((detLitA.pelaksanaan || {}).checklist || []);
  const urlCek = (kode) => (ceklisA.find(c => c.kode === kode) || {}).unduh_url;
  cek('checklist server membawa unduh_url foto/surat/draft, keterangan tanpa nama mentah',
    urlCek('FOTO') === `/api/dokumen/${dokFoto}/download`
    && urlCek('SURAT_SRIKANDI') === `/api/dokumen/${dokSurat}/download`
    && urlCek('DRAFT_ANEV') === `/api/dokumen/${dokDraft}/download`
    && !JSON.stringify(ceklisA).includes('mentah'), JSON.stringify(ceklisA).slice(0, 300));
  // Simpan pelaksanaan lewat endpoint tetap jalan walau tombol/
  // modal Catat Pelaksanaan dihapus; baris revisi DB tetap utuh,
  // hanya tidak ditampilkan lagi di Penggalian & Riwayat.
  const dbRev = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbRev.prepare(`INSERT INTO litmas_revisi (litmas_id,versi,tanggal,perubahan,snapshot,diubah_oleh)
    VALUES (?,1,'2026-12-16',?,?,?)`).run(lA,
    "kelengkapan: \"\" \u2192 'Lengkap'; penjamin_pernyataan: \"\" \u2192 '0'", '{}', fay.id);
  dbRev.close();
  const simpanPel = await api(sv.base, fay.cookie, 'PUT', `/api/litmas/${lA}`, {
    kelengkapan: 'Lengkap', pasal54: 'Pertimbangan uji 180',
    rekomendasi: 'Rekomendasi uji 180', penggalian_penjamin: 'Wawancara penjamin uji 180',
    penggalian_masyarakat: 'Wawancara masyarakat uji 180',
    penggalian_pemerintah: 'Wawancara pemerintah uji 180',
    penggalian_lain: 'Lain-lain uji 180', catatan_pelaksanaan: 'Catatan uji 180' });
  cek('simpan pelaksanaan PK penulis tetap jalan tanpa tombol/modal Catat Pelaksanaan',
    simpanPel.ok, simpanPel.teks.slice(0, 250));
  const detLitSesudah = (await api(sv.base, admin.cookie, 'GET', `/api/litmas/${lA}`)).json;
  cek('Hasil Penggalian tersimpan + terbaca di detail; data revisi DB utuh',
    detLitSesudah.penggalian_penjamin === 'Wawancara penjamin uji 180'
    && detLitSesudah.penggalian_masyarakat === 'Wawancara masyarakat uji 180'
    && detLitSesudah.rekomendasi === 'Rekomendasi uji 180'
    && (detLitSesudah.revisi || []).length >= 1,
    JSON.stringify({ g: detLitSesudah.penggalian_penjamin, r: (detLitSesudah.revisi || []).length }));
  const detB = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kB}`)).json;
  cek('Profil B: PK tampil dari penulis Litmas', detB.pk_nama === fay.nama, detB.pk_nama);
  const detC = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kC}`)).json;
  cek('Profil C: PK tampil dari alur', detC.pk_nama === 'Operator TPP 180', detC.pk_nama);
  const detD = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kD}`)).json;
  cek('Profil D: PK klien tetap menang', detD.pk_nama === 'PK Lain 180', detD.pk_nama);

  // Risiko peserta: Litmas 2026 Selesai (dianggap lulus anev) + alur.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kE = db2.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,asesmen_risiko)
    VALUES ('Klien Contoh 180E','Dewasa','REG-2026-180E','PB',?,'Rendah')`).run(fay.id).lastInsertRowid;
  const lE = db2.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1805/Lit.PB/10/XII/2026','Lapas Contoh 180','2026-12-10','Selesai','PB',?)`).run(kE, fay.id).lastInsertRowid;
  const alurE = db2.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,'PB','ANTRIAN_TPP','BERJALAN',?)`).run(kE, lE, fay.id).lastInsertRowid;
  const kF = db2.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,asesmen_risiko)
    VALUES ('Klien Contoh 180F','Dewasa','REG-2026-180F','PB',?,'Sedang')`).run(fay.id).lastInsertRowid;
  const lF = db2.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1806/Lit.PB/10/XII/2026','Lapas Contoh 180','2026-12-10','Selesai','PB',?)`).run(kF, fay.id).lastInsertRowid;
  db2.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,'PB','ANTRIAN_TPP','BERJALAN',?)`).run(kF, lF, fay.id);
  db2.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(fay.id, kE, lE);
  db2.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(fay.id, kF, lF);
  for (const l of [lE, lF]) db2.prepare(
    `INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,catatan) VALUES (?,?,'LAYAK_SIDANG','Layak uji 180')`)
    .run(l, pkLain.id);
  db2.close();

  const antrean = await api(sv.base, fay.cookie, 'GET', '/api/antrian-tpp');
  const rowE = (antrean.json || []).find(r => Number(r.litmas_id) === Number(lE));
  cek('antrean membawa risiko lama untuk prefill form',
    !!rowE && rowE.klien_asesmen_risiko === 'Rendah', JSON.stringify(rowE || {}).slice(0, 200));
  const jadwal = await api(sv.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2027-01-20', waktu: '09:00', tempat: 'Ruang Sidang Uji 180' });
  cek('operator buat jadwal sidang', jadwal.ok, jadwal.teks.slice(0, 200));
  const sidangId = jadwal.json.id;
  const daftarSalah = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${sidangId}/klien`,
    { litmas_id: lE, tingkat_risiko: 'Sangat Tinggi' });
  cek('risiko tidak sah ditolak 400', daftarSalah.status === 400, daftarSalah.teks.slice(0, 200));
  const daftar = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${sidangId}/klien`,
    { litmas_id: lE, deskripsi_usulan: 'Usulan 180', kelengkapan: 'Lengkap', tingkat_risiko: 'Tinggi' });
  cek('PK daftar peserta sekalian risiko Tinggi', daftar.ok && daftar.json.tingkat_risiko === 'Tinggi',
    daftar.teks.slice(0, 250));
  const db3 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const skE = db3.prepare('SELECT * FROM sidang_klien WHERE id=?').get(daftar.json.id);
  const klienE = db3.prepare('SELECT asesmen_risiko FROM klien WHERE id=?').get(kE);
  db3.close();
  cek('risiko tersimpan di peserta + klien (badge Profil ikut)',
    skE.tingkat_risiko === 'Tinggi' && klienE.asesmen_risiko === 'Tinggi',
    JSON.stringify({ sk: skE.tingkat_risiko, k: klienE.asesmen_risiko }));
  const detE = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kE}`)).json;
  cek('Profil E badge risiko Tinggi sesudah daftar sidang', detE.asesmen_risiko === 'Tinggi', detE.asesmen_risiko);
  const detSidang = (await api(sv.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`)).json;
  cek('detail sidang peserta membawa tingkat_risiko',
    ((detSidang.items || [])[0] || {}).tingkat_risiko === 'Tinggi',
    JSON.stringify((detSidang.items || [])[0] || {}).slice(0, 250));
  // Tanpa pilihan risiko: risiko lama utuh.
  const daftarF = await api(sv.base, fay.cookie, 'POST', `/api/alur/${alurE}/jadwal-sidang`,
    { sidang_id: sidangId, tingkat_risiko: 'Rendah' });
  cek('kasus sudah peserta tidak dobel (gerbang lama utuh)', !daftarF.ok, daftarF.teks.slice(0, 200));
  const jadwal2 = await api(sv.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2027-01-21', waktu: '09:00', tempat: 'Ruang Sidang Uji 180' });
  const daftarTanpa = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${jadwal2.json.id}/klien`,
    { litmas_id: lF, deskripsi_usulan: 'Usulan 180F' });
  const detF = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kF}`)).json;
  cek('daftar tanpa risiko: risiko lama Sedang tetap terbaca',
    daftarTanpa.ok && detF.asesmen_risiko === 'Sedang',
    JSON.stringify({ ok: daftarTanpa.ok, r: detF.asesmen_risiko }));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
