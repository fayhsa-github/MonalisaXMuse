// Uji v1.67 — Bukti Pelaksanaan Satu Pintu (Fayhsa 15 Des 2026
// 20:44 WIB): unggah bukti hanya dari Langkah Tugas di Tugas Saya;
// Litmas/alur/Profil 360 baca-saja bukti yang sama; pintu alur dan
// form Catat Pelaksanaan ditutup; tersimpan terbukti sesudah muat
// ulang; gagal jujur tidak tersimpan.
// Jalankan dari root salinan uji: node tools/test-v167.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi + UI satu pintu statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.67 di AGENTS.md sebelum Sebelum push, akar bug tercatat',
  agents.indexOf('## Definisi v1.67') >= 0
  && agents.indexOf('## Definisi v1.67') < agents.indexOf('## Sebelum push')
  && agents.includes('Bukti Pelaksanaan Satu Pintu')
  && agents.includes('dokumen generik'));
cek('UI: hanya satu fetch bukti-pelaksanaan (Langkah Tugas), tanpa modal/input bukti lain',
  (app.match(/bukti-pelaksanaan/g) || []).length === 1
  && !app.includes('openBuktiModal') && !app.includes('Tambah Bukti')
  && !app.includes('mLitPelFotoBukti') && !app.includes('mLitPelSuratSrikandi')
  && !app.includes('mLitPelSuratTugas') && !app.includes("/bukti'"));
cek('UI: bukti tampil bersih di Litmas/alur/Profil (v1.80: tanpa arahan/nama file)',
  app.includes('buktiPelaksanaanBacaSajaHTML')
  && !app.includes('Bukti Pelaksanaan (baca-saja)')
  && !app.includes('Ke Tugas Saya → Langkah Tugas')
  && app.includes('Bukti tersimpan ✓'));
cek('server: gerbang penulis+DIPROSES + POST alur bukti ditutup + riwayat GET tetap',
  srv.includes('SATU PINTU bukti pelaksanaan')
  && srv.includes('pintu kedua bukti DITUTUP')
  && srv.includes("app.get('/api/alur/:id/bukti'"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v167-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32767 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v167', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  return { ok: r.ok, status: r.status,
    cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    const lama = (await loginMentah(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  // v1.68 — Assign Layanan baru wajib dokumen usulan: helper test
  // lama mengunggah berkas usulan contoh dulu (perilaku baru memang
  // ditolak tanpa lampiran; bukti penolakan ada di test-v168).
  if (method === 'POST' && body && !body.dokumen_usulan_id) {
    const mLay = url.match(/^\/api\/klien\/(\d+)\/layanan$/);
    const kidUsulan = mLay ? mLay[1] : (url === '/api/registrasi/wizard-atomik' && body.layanan && body.klien_id ? body.klien_id : null);
    if (kidUsulan) {
      const fd = new FormData();
      fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-uji.pdf');
      const up = await fetch(base + '/api/klien/' + kidUsulan + '/dokumen-usulan', { method: 'POST', headers: { Cookie: cookie }, body: fd });
      const upJson = await up.json().catch(() => ({}));
      if (up.ok && upJson.id) { if (mLay) body = { ...body, dokumen_usulan_id: upJson.id }; else body = { ...body, layanan: { ...body.layanan, dokumen_usulan_id: upJson.id } }; }
    }
  }
  const r = await fetch(base + url, { method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function unggah(base, cookie, url, fields, files) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields || {})) if (v != null) fd.append(k, String(v));
  for (const [k, f] of Object.entries(files || {})) fd.append(k, new Blob([f.data], { type: f.type }), f.nama);
  const r = await fetch(base + url, { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
function pdfTeks(baris) {
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const isi = 'BT /F1 12 Tf 50 800 Td ' + baris.map((b, i) => `${i ? '0 -18 Td ' : ''}(${esc(b)}) Tj`).join(' ') + ' ET';
  const objek = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let pdf = '%PDF-1.4\n'; const offsets = [];
  objek.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`
    + offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
    + `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}
const JPG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xDB, 0, 67, 0, 8, 6, 6, 7, 6, 5, 8, 7, 7, 7, 9, 9, 8, 10, 12, 20, 13, 12, 11, 11, 12, 25, 18, 19, 15, 20, 29, 26, 31, 30, 29, 26, 28, 28, 32, 44, 39, 41, 39, 37, 38, 41, 40, 59, 52, 53, 52, 52, 52, 53, 55, 61, 62, 62, 62, 62, 62, 62, 62, 62, 62, 0xFF, 0xC0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0, 0xFF, 0xC4, 0, 31, 0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0xFF, 0xDA, 0, 8, 1, 1, 0, 0, 63, 0, 0xFB, 0xD2, 0x8A, 0x28, 3, 0xFF, 0xD9]);
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

console.log('== Sandbox DB segar: satu pintu bukti ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const penulis = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login peran seed', [admin, kepala, reg, penulis].every(x => x.ok && x.id));
  async function buatLitmas2027(namaKlien) {
    const k = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
    const r = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 167' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r.json.id}`, { klien_id: k.json.id });
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
      { registrasi_id: r.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
        jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 167', tgl_permintaan: '2027-01-04',
        tgl_diterima: '2027-01-05',
        no_permintaan: 'WP.10.PAS.8/PK.07.01/167/' + Math.floor(Math.random() * 900 + 100) + '/2027' });
    const tugas = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: r.json.id,
        litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
    return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
  }
  const A = await buatLitmas2027('Klien Satu Pintu 167');
  cek('fixture Litmas 2027 + tugas penulis', !!A.litmasId && !!A.tugasId, JSON.stringify(A));
  const suratPdf = pdfTeks(['SURAT TUGAS', 'Nomor: WP.10.PAS.8/PK.07.01/167/2027',
    'Tanggal 4 Januari 2027 Perihal Surat tugas Litmas uji satu pintu Kepada: PK Uji']);

  console.log('== Pintu kedua ditutup sebelum/sesudah Mulai ==');
  let r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-dini.jpg' } });
  cek('unggah sebelum Mulai (BARU) ditolak 400 arahan Tugas Saya',
    r.status === 400 && /Tugas Saya/.test(r.teks), r.teks.slice(0, 220));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  cek('Mulai + rencana diterima', r.ok, r.teks.slice(0, 200));
  const tugasRows = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas')).json;
  const rowA = (Array.isArray(tugasRows) ? tugasRows : tugasRows.rows).find(t => t.id === A.tugasId);
  cek('tugas punya alur untuk uji pintu alur', !!rowA.alur_id, JSON.stringify(rowA).slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/alur/${rowA.alur_id}/bukti`,
    { judul: 'Foto kunjungan', jenis: 'CATATAN', catatan: '' },
    { file: { data: JPG, type: 'image/jpeg', nama: 'foto-alur.jpg' } });
  cek('POST bukti alur (akar bug generik) ditolak 400 arahan Tugas Saya',
    r.status === 400 && /Tugas Saya/.test(r.teks), r.teks.slice(0, 240));
  for (const [nama, siapa] of [['Registrasi', reg], ['Kepala', kepala], ['Admin TU', admin]]) {
    r = await unggah(sv.base, siapa.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
      { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-' + nama + '.jpg' } });
    cek(`unggah bukti oleh ${nama} ditolak 403 satu pintu penulis`,
      r.status === 403 && /Tugas Saya/.test(r.teks), r.teks.slice(0, 220));
  }
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { surat_tugas: { data: suratPdf, type: 'application/pdf', nama: 'surat-ttd.pdf' } });
  cek('surat tugas bertanda tangan alur baru ditolak 400 arahan PDF Srikandi',
    r.status === 400 && /Srikandi/.test(r.teks), r.teks.slice(0, 240));
  let lit = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('semua penolakan di atas tidak menyimpan bukti apa pun',
    !lit.pelaksanaan.foto && !lit.pelaksanaan.surat_srikandi,
    JSON.stringify(lit.pelaksanaan.checklist));

  console.log('== Unggah Langkah Tugas tersimpan + tampil lagi ==');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { catatan: 'Kunjungan rumah selesai' },
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-langkah-167.jpg' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-srikandi-167.pdf' } });
  cek('unggah foto+surat Srikandi diterima, checklist tercentang di respons',
    r.ok && r.json.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg'
    && r.json.pelaksanaan.surat_srikandi.nama_asli === 'surat-srikandi-167.pdf'
    && r.json.pelaksanaan.checklist.find(c => c.kode === 'FOTO').selesai === 1
    && r.json.pelaksanaan.checklist.find(c => c.kode === 'SURAT_SRIKANDI').selesai === 1,
    r.teks.slice(0, 320));
  const semuaUploads167 = readdirSync(path.join(dir, 'uploads'), { recursive: true }).map(String);
  cek('file bukti tertulis terklasifikasi di uploads sandbox (v1.77)',
    semuaUploads167.some(f => f.includes('foto-bukti-pelaksanaan') && f.includes('foto-langkah-167'))
    && semuaUploads167.some(f => f.includes('surat-tugas-srikandi') && f.includes('surat-srikandi-167')),
    semuaUploads167.join(','));
  const tugas2 = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas')).json;
  const row2 = (Array.isArray(tugas2) ? tugas2 : tugas2.rows).find(t => t.id === A.tugasId);
  cek('muat ulang Tugas Saya: checklist foto+surat tetap tercentang, tahap BUKTI_LENGKAP',
    row2.pelaksanaan.tahap === 'BUKTI_LENGKAP'
    && row2.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg'
    && row2.pelaksanaan.surat_srikandi.nama_asli === 'surat-srikandi-167.pdf',
    JSON.stringify(row2.pelaksanaan).slice(0, 300));
  const profil = (await api(sv.base, penulis.cookie, 'GET', `/api/klien/${A.klienId}`)).json;
  const litProfil = (profil.litmas || []).find(l => Number(l.id) === Number(A.litmasId));
  cek('Profil 360 baris Litmas menampilkan bukti yang sama (pelaksanaan)',
    !!litProfil && litProfil.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg'
    && litProfil.pelaksanaan.surat_srikandi.nama_asli === 'surat-srikandi-167.pdf',
    JSON.stringify(litProfil && litProfil.pelaksanaan).slice(0, 300));
  cek('tab Dokumen Profil 360 memuat foto + surat Srikandi',
    (profil.dokumen || []).some(d => d.jenis === 'Foto Bukti Pelaksanaan' && d.nama_asli === 'foto-langkah-167.jpg')
    && (profil.dokumen || []).some(d => d.jenis === 'Surat Tugas Srikandi' && d.nama_asli === 'surat-srikandi-167.pdf'),
    JSON.stringify((profil.dokumen || []).map(d => d.jenis + ':' + d.nama_asli)));
  const alur = (await api(sv.base, penulis.cookie, 'GET', `/api/alur/${rowA.alur_id}`)).json;
  cek('detail alur menampilkan pelaksanaan yang sama + riwayat bukti tercatat',
    alur.pelaksanaan && alur.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg'
    && (alur.bukti || []).some(b => b.dokumen_nama === 'foto-langkah-167.jpg'),
    JSON.stringify(alur.pelaksanaan || {}).slice(0, 260));
  const buktiGet = await api(sv.base, penulis.cookie, 'GET', `/api/alur/${rowA.alur_id}/bukti`);
  cek('GET riwayat bukti alur tetap jalan (data lama tidak rusak)',
    buktiGet.ok && Array.isArray(buktiGet.json) && buktiGet.json.length >= 2,
    buktiGet.teks.slice(0, 200));
  lit = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('detail Litmas menampilkan bukti yang sama',
    lit.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg'
    && lit.pelaksanaan.surat_terbaca.label_surat === 'Surat tugas Litmas uji satu pintu • 4 Januari 2027',
    JSON.stringify(lit.pelaksanaan.surat_terbaca || {}));

  console.log('== Gagal jujur + Catat Pelaksanaan tanpa file ==');
  const B = await buatLitmas2027('Klien Gagal Jujur 167');
  await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${B.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${B.litmasId}/bukti-pelaksanaan`, {},
    { foto_bukti: { data: Buffer.from('bukan gambar'), type: 'image/jpeg', nama: 'foto-palsu.jpg' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-b.pdf' } });
  cek('foto palsu ditolak 400', r.status === 400, r.teks.slice(0, 220));
  lit = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${B.litmasId}`)).json;
  cek('gagal unggah = tidak ada yang tersimpan (termasuk surat pendampingnya)',
    !lit.pelaksanaan.foto && !lit.pelaksanaan.surat_srikandi,
    JSON.stringify(lit.pelaksanaan.checklist));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/litmas/${A.litmasId}`,
    { kelengkapan: 'Lengkap', pasal54: '', rekomendasi: 'Layak',
      penggalian_penjamin: 'Sanggup', penggalian_masyarakat: '', penggalian_pemerintah: '',
      penggalian_lain: '', catatan_pelaksanaan: 'Catatan dari Catat Pelaksanaan' });
  cek('Catat Pelaksanaan (tanpa file, tanpa status manual v1.73) tetap mencatat penggalian',
    r.ok, r.teks.slice(0, 220));
  lit = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('bukti tetap utuh sesudah Catat Pelaksanaan',
    lit.pelaksanaan.foto.nama_asli === 'foto-langkah-167.jpg' && lit.rekomendasi === 'Layak',
    JSON.stringify(lit.pelaksanaan.foto || {}));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v1.67: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
