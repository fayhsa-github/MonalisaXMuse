// Uji v1.84 — Preview file dulu, baru Download (aturan Fayhsa
// 17 Des 2026: semua file yang bisa diunduh preview dulu pakai
// modal, unduh sungguhan hanya tombol Download di modal itu;
// KECUALI draft sprint Google Docs yang tetap langsung membuka
// Google Docs karena mesti akun Google PK itu sendiri).
// Tanpa Playwright: statis audit permukaan + unit fungsi preview
// asli + server sandbox (nama unduhan rapi semua jenis, scope
// endpoint unduh tidak berubah).
// Jalankan dari root salinan uji: node tools/test-v184.mjs
import { readFileSync, writeFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const seg = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.84 di AGENTS.md sesudah v1.83, sebelum Sebelum push, memuat pengecualian Google Docs',
  agents.indexOf('## Definisi v1.84') > agents.indexOf('## Definisi v1.83')
  && agents.indexOf('## Definisi v1.84') < agents.indexOf('## Sebelum push')
  && agents.includes('Preview File Dulu, Baru Download')
  && agents.includes('KECUALI draft sprint Google Docs'));

console.log('== Statis: satu pintu preview, tidak ada unduh langsung ==');
cek('satu pintu bukaPreviewFile + tombolPreviewHTML + jaring pengaman POLA_UNDUH_V184',
  (app.match(/async function bukaPreviewFile\(/g) || []).length === 1
  && (app.match(/function tombolPreviewHTML\(/g) || []).length === 1
  && app.includes('const POLA_UNDUH_V184')
  && app.includes("document.addEventListener('click'"));
cek('tombol Download hanya di modal preview (blob + nama dari header server)',
  (app.match(/⬇ Download<\/a>/g) || []).length === 1
  && app.includes('download="${esc(nama)}"')
  && app.includes("namaFileDariHeaderV184(r.headers.get('content-disposition'), namaCadangan)"));
cek('tidak ada tautan unduh langsung tersisa (href /api/.../download, unduh=1, template, window.open /api)',
  !/href="\/api\/[^"]*(download|unduh=|template)/.test(app)
  && !app.includes("window.open('/api/")
  && !/href="\$\{esc\([^)]*download_url/.test(app)
  && !app.includes('target="_blank" rel="noopener">⬇'));
cek('satu-satunya target _blank tersisa = draft sprint Google Docs (pengecualian Fayhsa)',
  (app.match(/target="_blank"/g) || []).length === 2
  && app.includes('href="${esc(sprint.url)}" target="_blank"')
  && app.includes('href="${esc(r.sprint_url)}" target="_blank"')
  && !/POLA_UNDUH_V184[^;]*sprint\.url/.test(app),
  String((app.match(/target="_blank"/g) || []).length));
const permukaan = [
  ['dokumen Profil 360 semua jenis', "tombolPreviewHTML('/api/dokumen/' + d.id + '/download', 'Unduh', d.jenis"],
  ['dokumen usulan per kedudukan', "tombolPreviewHTML('/api/dokumen/' + du.id + '/download'"],
  ['dokumen penerimaan klien kedudukan', "x.dasar_hukum_dokumen_id + '/download', 'Dokumen Penerimaan Klien'"],
  ['dokumen penerimaan klien Detail Registrasi', "r.dasar_hukum_dokumen_id + '/download', 'Dokumen Penerimaan Klien'"],
  ['bukti baca-saja Alur Kasus', 'tombolPreviewHTML(dok.download_url'],
  ['draft detail Litmas/diskusi Anev', 'tombolPreviewHTML(l.pelaksanaan.laporan_draft.download_url'],
  ['draft antrean Anev', 'tombolPreviewHTML(r.laporan_draft.download_url'],
  ['checklist Langkah Tugas', 'tombolPreviewHTML(c.unduh_url'],
  ['Langkah Tugas foto', "tombolPreviewHTML(pel.foto.download_url, '⬇ Unduh', 'Foto Pelaksanaan Tugas'"],
  ['Langkah Tugas surat Srikandi', "tombolPreviewHTML(pel.surat_srikandi.download_url, '⬇ Unduh', 'Surat Tugas'"],
  ['Langkah Tugas draft', "tombolPreviewHTML(pel.laporan_draft.download_url, '⬇ Unduh', 'Laporan Litmas Draft'"],
  ['PDF final Srikandi modal Kirim Srikandi', "'Lihat PDF Final Srikandi'"],
  ['laporan Sidang TPP cetak', "tombolPreviewHTML('/api/sidang/' + s.id + '/laporan',"],
  ['laporan Sidang TPP unduh', "'/laporan?unduh=1', '⬇ Unduh Laporan'"],
  ['laporan peserta sidang', "'/laporan?sidang_klien_id=' + it.id"],
  ['rekap absensi cetak', "tombolPreviewHTML('/api/sidang/' + s.id + '/rekap-absensi-pk',"],
  ['rekap absensi unduh', "'/rekap-absensi-pk?unduh=1', '⬇ Unduh Rekap'"],
  ['template CSV impor klien', "tombolPreviewHTML('/api/import/template'"],
  ['sprint lokal', 'data-preview-url="/api/litmas/${litmasId}/sprint"'],
  ['surat tugas cetak', "tombolPreviewHTML('/api/surat-tugas/' + st.id + '/cetak'"],
  ['foto klien besar Profil 360', 'data-preview-url="/api/klien/${k.id}/foto"'],
  ['foto Profil Saya', 'data-preview-url="/api/profil/foto"'],
];
for (const [nama, penanda] of permukaan) cek('permukaan preview: ' + nama, app.includes(penanda), penanda);
cek('nama file mentah tidak ditampilkan (nama_asli hilang dari UI)',
  !app.includes('nama_asli'));
cek('modal tidak menumpuk: preview mengganti isi, Tutup memulihkan modal sebelumnya (node DOM utuh)',
  app.includes('fragBody.appendChild(body.firstChild)')
  && app.includes('body.appendChild(sebelum.body)')
  && app.includes('if (typeof PREVIEW_FILE')
  && app.includes('tutupPreviewFile(); return;'));
cek('preview PDF iframe, gambar img, HTML iframe tersandbox, format lain keterangan',
  app.includes("jenis === 'pdf'") && app.includes("jenis === 'gambar'")
  && app.includes('sandbox="allow-scripts allow-modals"')
  && app.includes('Pratinjau tidak tersedia untuk format'));
cek('CSS modal preview lebar + HP rapi',
  css.includes('.modal.modal-preview{max-width:920px}')
  && css.includes('.preview-file-frame') && css.includes('height:62dvh'));
cek('server nama unduhan rapi semua jenis (bukan nama mentah)',
  srv.includes("|| String(d.jenis || 'Dokumen')")
  && !srv.includes('if (!label) return d.nama_asli;'));
cek('scope endpoint unduh server tidak berubah (gerbang existing tetap)',
  srv.includes("app.get('/api/dokumen/:id/download', requireAuth")
  && srv.includes('bolehDiskusiAnev(req.user, lDok, false)')
  && srv.includes("res.download(berkasUnduh, namaUnduhanDokumenV180(d))"));

console.log('== Unit: fungsi preview asli ==');
const unit = new Function(
  seg('function namaFileDariHeaderV184', '// Tombol permukaan pemanggil')
  + '; return { namaFileDariHeaderV184, jenisPreviewV184, labelFormatV184, ukuranFileV184 };')();
cek('nama dari header filename*=UTF-8 (format rapi v1.80) terbaca utuh',
  unit.namaFileDariHeaderV184(
    "attachment; filename*=UTF-8''Foto%20Pelaksanaan%20Tugas%20-%201801-Lit.PB-10-XII-2026%20-%202026-12-16.jpg",
    'cadangan.jpg') === 'Foto Pelaksanaan Tugas - 1801-Lit.PB-10-XII-2026 - 2026-12-16.jpg');
cek('nama dari header filename biasa; tanpa header pakai cadangan permukaan',
  unit.namaFileDariHeaderV184('attachment; filename="template-impor-klien.csv"', 'x')
    === 'template-impor-klien.csv'
  && unit.namaFileDariHeaderV184(null, 'laporan-sidang-tpp-3.html') === 'laporan-sidang-tpp-3.html'
  && unit.namaFileDariHeaderV184('', null) === 'dokumen');
cek('jenis preview: PDF/gambar/HTML tampil, DOCX/CSV keterangan',
  unit.jenisPreviewV184('application/pdf', 'a.pdf') === 'pdf'
  && unit.jenisPreviewV184('image/jpeg', 'a.jpg') === 'gambar'
  && unit.jenisPreviewV184('text/html; charset=utf-8', 'a.html') === 'html'
  && unit.jenisPreviewV184('application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a.docx') === 'lain'
  && unit.jenisPreviewV184('text/csv', 'template.csv') === 'lain'
  && unit.labelFormatV184('text/csv', 'template-impor-klien.csv') === 'CSV'
  && unit.labelFormatV184('', 'draft.docx') === 'DOCX');
cek('ukuran file terbaca KB/MB', unit.ukuranFileV184(2048) === '2 KB'
  && unit.ukuranFileV184(1536 * 1024) === '1,5 MB');
const pola = new Function(seg('const POLA_UNDUH_V184', 'document.addEventListener')
  + '; return POLA_UNDUH_V184;')();
cek('jaring pengaman menangkap semua pola unduh Monalisa, bukan Google Docs/hash',
  pola.test('/api/dokumen/12/download') && pola.test('/api/import/template')
  && pola.test('/api/import/litmas-template') && pola.test('/api/import/sidang-tpp-template')
  && pola.test('/api/sidang/3/laporan?unduh=1') && pola.test('/api/sidang/3/rekap-absensi-pk')
  && pola.test('/api/klien/4/foto') && pola.test('/api/profil/foto')
  && pola.test('/api/litmas/5/sprint') && pola.test('/api/surat-tugas/6/cetak')
  && !pola.test('https://docs.google.com/document/d/contoh/edit')
  && !pola.test('#/klien') && !pola.test('/api/klien/4'));

// ---------- server sandbox ----------
console.log('== Server sandbox: nama unduhan + scope ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v184-'));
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
  const port = 33184 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v184', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk184', password: 'uji12345', nama: 'PK Contoh 184',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012184', jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk184lain', password: 'uji12345', nama: 'PK Lain 184',
      peran: 'PK', seksi: 'BKA', nip: '199001012020012185', jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk184', 'uji12345');
  const pkLain = await login(sv.base, 'pk184lain', 'uji12345');
  cek('login admin + PK contoh + PK lain', admin.ok && pk.ok && pkLain.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kA = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Contoh 184','Dewasa','REG-2026-184','PB',?)`).run(pk.id).lastInsertRowid;
  const lA = db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1841/Lit.PB/10/XII/2026','Lapas Contoh 184','2026-12-10','Diproses','PB',?)`)
    .run(kA, pk.id).lastInsertRowid;
  const buatDok = (jenis, namaAsli, namaFile, mime) => {
    writeFileSync(path.join(dir, 'uploads', namaFile), 'isi-uji-184-' + jenis);
    return db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,mime,uploaded_by,created_at)
      VALUES (?,?,?,?,?,?,?,'2026-12-17 10:00:00')`).run(kA, lA, jenis, namaAsli, namaFile, mime, pk.id).lastInsertRowid;
  };
  const dokFoto = buatDok('Foto Bukti Pelaksanaan', 'IMG_mentah_184.JPG', 'foto-184.jpg', 'image/jpeg');
  const dokFinal = buatDok('Laporan Hasil Sidang TPP (Srikandi)', 'final-mentah-184.pdf', 'final-184.pdf', 'application/pdf');
  const dokSprint = buatDok('Sprint Litmas', 'sprint-mentah-184.docx', 'sprint-184.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  const dokTtd = buatDok('Sprint Bertandatangan', 'ttd-mentah-184.pdf', 'ttd-184.pdf', 'application/pdf');
  const dokUsulan = buatDok('Dokumen Usulan', 'usulan-mentah-184.pdf', 'usulan-184.pdf', 'application/pdf');
  db.close();

  const ambil = async (cookie, url) => {
    const r = await fetch(sv.base + url, { headers: { Cookie: cookie } });
    const teks = await r.text();
    return { status: r.status, cd: decodeURIComponent(r.headers.get('content-disposition') || ''),
      ct: r.headers.get('content-type') || '', teks };
  };
  const foto = await ambil(admin.cookie, `/api/dokumen/${dokFoto}/download`);
  cek('bukti foto: nama rapi format disepakati + isi file utuh untuk preview',
    foto.status === 200
    && foto.cd.includes('Foto Pelaksanaan Tugas - 1841-Lit.PB-10-XII-2026 - 2026-12-17.jpg')
    && foto.teks.includes('isi-uji-184'));
  for (const [nama, id, harap] of [
    ['PDF final Srikandi', dokFinal, 'Laporan Hasil Sidang TPP (Srikandi) - 1841-Lit.PB-10-XII-2026 - 2026-12-17.pdf'],
    ['DOCX sprint', dokSprint, 'Sprint Litmas - 1841-Lit.PB-10-XII-2026 - 2026-12-17.docx'],
    ['scan TTD sprint', dokTtd, 'Sprint Bertandatangan - 1841-Lit.PB-10-XII-2026 - 2026-12-17.pdf'],
    ['dokumen usulan', dokUsulan, 'Dokumen Usulan - 1841-Lit.PB-10-XII-2026 - 2026-12-17.pdf'],
  ]) {
    const h = await ambil(admin.cookie, `/api/dokumen/${id}/download`);
    cek(`nama unduhan rapi ${nama}, tanpa nama mentah`,
      h.status === 200 && h.cd.includes(harap) && !h.cd.includes('mentah'), h.cd);
  }
  const tpl = await ambil(admin.cookie, '/api/import/template');
  cek('template CSV tetap endpoint existing berheader nama file',
    tpl.status === 200 && tpl.cd.includes('template-impor-klien.csv') && tpl.ct.includes('csv'),
    tpl.cd + ' ' + tpl.ct);
  const tanpaLogin = await fetch(sv.base + `/api/dokumen/${dokFoto}/download`);
  await tanpaLogin.text();
  cek('tanpa login endpoint unduh tetap tertutup (bukan jalur publik baru)',
    [401, 403, 302].includes(tanpaLogin.status), String(tanpaLogin.status));
  const asing = await ambil(pkLain.cookie, `/api/dokumen/${dokFoto}/download`);
  cek('PK luar caseload tetap 403 di endpoint preview/unduh yang sama',
    asing.status === 403, String(asing.status));
  const pemilik = await ambil(pk.cookie, `/api/dokumen/${dokFoto}/download`);
  cek('PK pemilik caseload tetap bisa membuka file-nya', pemilik.status === 200);
} finally {
  await sv.berhenti();
}

console.log(`\n== Ringkasan v1.84: ${lulus} lulus, ${gagal} gagal ==`);
process.exit(gagal ? 1 : 0);
