// Uji v2.70 — Foto pelaksanaan berkoordinat (Fayhsa 22 Des 2026:
// foto wawancara klien, foto penjamin, foto RT/RW atau perwakilan
// wilayah, masing-masing dengan koordinatnya; "Ini foto wawancara
// bukti pelaksanaan tugas ya" — bukti resmi Langkah Tugas).
// Foto wawancara wajib lanjut tahap (foto lama tetap sah),
// penjamin + RT/RW diminta tidak menghalangi draft. Koordinat
// GPS/EXIF/manual, tanpa koordinat diterima jujur, invalid
// ditolak, koordinat tidak masuk audit/publik.
// Jalankan: node tools/test-v270.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v2.70 di arsip sesudah v2.69 + aturan hidup foto berkoordinat',
  arsip.indexOf('## Definisi v2.70') > arsip.indexOf('## Definisi v2.69')
  && agents.includes('Foto pelaksanaan berkoordinat (v2.70'));
cek('blok CSS v2.70 sesudah v2.69',
  css.indexOf('v2.70 — Foto pelaksanaan berkoordinat') > css.indexOf('v2.69 — Asesmen PK'));
cek('login tidak disentuh blok v2.70',
  !app.slice(app.indexOf('// v2.70 — tiga foto pelaksanaan'),
    app.indexOf('async function submitDraftLangkah')).includes('auth-v8')
  && !srv.slice(srv.indexOf('// v2.70 — tiga foto pelaksanaan'),
    srv.indexOf('const JENIS_DOKUMEN_USULAN_V168')).includes('loginView'));
cek('kompresi v2.59 berlaku foto bukti + EXIF dibaca sebelum kompresi',
  srv.indexOf('bacaExifGpsV270(x.f.path)') > 0
  && srv.indexOf('bacaExifGpsV270(x.f.path)')
     < srv.indexOf('kompresBerkasGambarV259(f, 1920)'));
cek('tiga jenis foto bukti + gerbang wawancara/lama + penjamin RT-RW tidak menghalangi',
  srv.includes("JENIS_FOTO_WAWANCARA_V270 = 'Foto Wawancara Klien'")
  && srv.includes("JENIS_FOTO_PENJAMIN_V270 = 'Foto Penjamin'")
  && srv.includes("JENIS_FOTO_RT_RW_V270 = 'Foto RT/RW Perwakilan Wilayah'")
  && srv.includes("kurang.push('foto wawancara klien')")
  && srv.includes('penjamin/RT-RW tidak menghalangi'));
cek('koordinat: GPS/EXIF/manual + invalid ditolak + audit sensitif',
  srv.includes('function bacaExifGpsV270') && srv.includes('function validasiKoordinatV270')
  && srv.includes('koordinat tidak tercatat')
  && srv.includes('koordinat|lintang|bujur')
  && app.includes('ambilGpsFotoV270') && app.includes('capture="environment"'));
cek('UI tiga slot di Langkah Tugas + koreksi + peta checklist',
  app.includes("slotFotoKoordinatV270(t, 'foto_wawancara'")
  && app.includes("slotFotoKoordinatV270(t, 'foto_penjamin'")
  && app.includes("slotFotoKoordinatV270(t, 'foto_rt_rw'")
  && app.includes('submitKoordinatFotoV270') && app.includes('c.peta_url'));
cek('foto bukti bukan foto profil/asesmen: slot tidak menyentuh foto profil klien',
  !app.slice(app.indexOf('function slotFotoKoordinatV270'),
    app.indexOf('async function submitDraftLangkah')).includes('foto_dokumen_id')
  && !srv.slice(srv.indexOf('// v2.70 — tiga foto pelaksanaan'),
    srv.indexOf('const JENIS_DOKUMEN_USULAN_V168')).includes('asesmen_klien'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v270-'));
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
let portBerikut = 32770 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v270', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
// JPEG ber-EXIF GPS: lat 6°12'S = -6.2, lng 106°48'E = 106.8.
function jpgExifGps() {
  const tiff = Buffer.alloc(8 + 18 + 66 + 24 + 24 + 12);
  tiff.write('II', 0, 'latin1'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4);
  const gpsOff = 26, latOff = gpsOff + 66, lngOff = latOff + 24, tglOff = lngOff + 24;
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x8825, 10); tiff.writeUInt16LE(4, 12);
  tiff.writeUInt32LE(1, 14); tiff.writeUInt32LE(gpsOff, 18);
  tiff.writeUInt32LE(0, 22);
  tiff.writeUInt16LE(5, gpsOff);
  const entri = (i, tag, tipe, hitung, nilai) => {
    const e = gpsOff + 2 + i * 12;
    tiff.writeUInt16LE(tag, e); tiff.writeUInt16LE(tipe, e + 2);
    tiff.writeUInt32LE(hitung, e + 4);
    if (typeof nilai === 'string') tiff.write(nilai, e + 8, 'latin1');
    else tiff.writeUInt32LE(nilai, e + 8);
  };
  entri(0, 1, 2, 2, 'S\0');
  entri(1, 2, 5, 3, latOff);
  entri(2, 3, 2, 2, 'E\0');
  entri(3, 4, 5, 3, lngOff);
  entri(4, 29, 2, 11, tglOff);
  tiff.writeUInt32LE(0, gpsOff + 2 + 5 * 12);
  const rasional = (off, nilai) => nilai.forEach(([a, b], i) => {
    tiff.writeUInt32LE(a, off + i * 8); tiff.writeUInt32LE(b, off + i * 8 + 4);
  });
  rasional(latOff, [[6, 1], [12, 1], [0, 1]]);
  rasional(lngOff, [[106, 1], [48, 1], [0, 1]]);
  tiff.write('2026:12:22\0', tglOff, 'latin1');
  const app1 = Buffer.concat([Buffer.from([0xFF, 0xE1, 0, 0]),
    Buffer.from('Exif\0\0', 'latin1'), tiff]);
  app1.writeUInt16BE(app1.length - 2, 2);
  return Buffer.concat([Buffer.from([0xFF, 0xD8]), app1, JPG.subarray(2)]);
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

console.log('== Sandbox v2.70 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const penulis = await login(sv.base, 'fayhsa', 'fayhsa123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_lain270', password: 'uji12345', nama: 'PK Lain 270',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012701', jabatan_fungsional: 'PK_MUDA' });
  const pkLain = await login(sv.base, 'pk_lain270', 'uji12345');
  cek('login Admin/Registrasi/penulis/PK lain',
    [admin, reg, penulis, pkLain].every(x => x.ok && x.id));

  async function buatLitmas2027(namaKlien) {
    const k = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
    const r = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 270' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r.json.id}`, { klien_id: k.json.id });
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
      { registrasi_id: r.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
        jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 270', tgl_permintaan: '2027-01-04',
        tgl_diterima: '2027-01-05',
        no_permintaan: 'WP.10.PAS.8/PK.07.01/270/' + Math.floor(Math.random() * 900 + 100) + '/2027' });
    const tugas = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: r.json.id,
        litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
    await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${tugas.json.id}`,
      { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
    return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
  }
  const suratPdf = pdfTeks(['SURAT TUGAS', 'Nomor: WP.10.PAS.8/PK.07.01/270/2027',
    'Tanggal 4 Januari 2027 Perihal Surat tugas Litmas uji foto koordinat Kepada: PK Uji']);

  console.log('== Tiga foto: GPS + EXIF + tanpa koordinat ==');
  const A = await buatLitmas2027('Klien Foto Koordinat 270');
  let r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { catatan: 'Wawancara klien, penjamin, RT setempat',
      foto_wawancara_lat: '-6.2000000', foto_wawancara_lng: '106.8000000',
      foto_wawancara_sumber: 'GPS', foto_wawancara_waktu: '2026-12-22T01:20:00.000Z',
      foto_wawancara_akurasi: '8' },
    { foto_wawancara: { data: JPG, type: 'image/jpeg', nama: 'wawancara-klien.jpg' },
      foto_penjamin: { data: jpgExifGps(), type: 'image/jpeg', nama: 'penjamin-exif.jpg' },
      foto_rt_rw: { data: PNG_1PX, type: 'image/png', nama: 'rt-rw.png' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-270.pdf' } });
  const pelA = r.json && r.json.pelaksanaan;
  cek('tiga foto + surat tersimpan, tahap BUKTI_LENGKAP',
    r.ok && pelA.tahap === 'BUKTI_LENGKAP' && pelA.foto_wawancara
    && pelA.foto_penjamin && pelA.foto_rt_rw && pelA.surat_srikandi,
    r.teks.slice(0, 400));
  cek('wawancara: koordinat GPS + waktu + akurasi + tautan peta',
    pelA.foto_wawancara.koordinat.lat === -6.2
    && pelA.foto_wawancara.koordinat.lng === 106.8
    && pelA.foto_wawancara.koordinat.sumber === 'GPS'
    && pelA.foto_wawancara.koordinat.akurasi === 8
    && pelA.foto_wawancara.koordinat.peta_url.includes('google.com/maps?q=-6.2,106.8'),
    JSON.stringify(pelA.foto_wawancara.koordinat));
  cek('penjamin: koordinat EXIF terbaca server (-6.2, 106.8)',
    pelA.foto_penjamin.koordinat
    && Math.abs(pelA.foto_penjamin.koordinat.lat + 6.2) < 1e-9
    && Math.abs(pelA.foto_penjamin.koordinat.lng - 106.8) < 1e-9
    && pelA.foto_penjamin.koordinat.sumber === 'EXIF',
    JSON.stringify(pelA.foto_penjamin.koordinat));
  cek('RT/RW tanpa koordinat diterima, tercatat jujur',
    pelA.foto_rt_rw.koordinat === null
    && pelA.foto_rt_rw.koordinat_teks === 'koordinat tidak tercatat'
    && pelA.checklist.find(c => c.kode === 'FOTO_RT_RW').selesai === 1
    && pelA.checklist.find(c => c.kode === 'FOTO').selesai === 1
    && pelA.checklist.find(c => c.kode === 'FOTO_PENJAMIN').peta_url.includes('google.com/maps'));
  const uploads270 = readdirSync(path.join(dir, 'uploads'), { recursive: true }).map(String);
  cek('folder terklasifikasi tiga foto',
    uploads270.some(f => f.includes('foto-wawancara-klien'))
    && uploads270.some(f => f.includes('foto-penjamin'))
    && uploads270.some(f => f.includes('foto-rt-rw-perwakilan-wilayah')),
    uploads270.join(','));

  console.log('== Invalid + gerbang PK lain + koreksi manual ==');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { foto_wawancara_lat: '999', foto_wawancara_lng: '106.8', foto_wawancara_sumber: 'GPS' },
    { foto_wawancara: { data: JPG, type: 'image/jpeg', nama: 'wawancara-invalid.jpg' } });
  let litA = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('koordinat invalid ditolak 400, foto lama utuh tidak tersimpan baru',
    r.status === 400 && /tidak valid/.test(r.teks)
    && litA.pelaksanaan.foto_wawancara.nama_asli === 'wawancara-klien.jpg',
    r.teks.slice(0, 240));
  r = await unggah(sv.base, pkLain.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { foto_penjamin: { data: JPG, type: 'image/jpeg', nama: 'penjamin-orang-lain.jpg' } });
  cek('PK bukan penulis ditolak 403', r.status === 403, r.teks.slice(0, 200));
  const dokRt = litA.pelaksanaan.foto_rt_rw.id;
  r = await api(sv.base, pkLain.cookie, 'PUT',
    `/api/litmas/${A.litmasId}/bukti-foto/${dokRt}/koordinat`,
    { koordinat_lat: '-6.21', koordinat_lng: '106.81' });
  cek('koreksi koordinat PK lain ditolak 403', r.status === 403, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT',
    `/api/litmas/${A.litmasId}/bukti-foto/${dokRt}/koordinat`,
    { koordinat_lat: '-6,21', koordinat_lng: '106,81' });
  cek('koreksi manual penulis tersimpan sumber MANUAL',
    r.ok && r.json.dokumen.koordinat.lat === -6.21
    && r.json.dokumen.koordinat.sumber === 'MANUAL', r.teks.slice(0, 300));
  r = await api(sv.base, penulis.cookie, 'PUT',
    `/api/litmas/${A.litmasId}/bukti-foto/${dokRt}/koordinat`,
    { koordinat_lat: '-6.21', koordinat_lng: '' });
  cek('koreksi separuh koordinat ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT',
    `/api/litmas/${A.litmasId}/bukti-foto/${dokRt}/koordinat`,
    { koordinat_lat: '', koordinat_lng: '' });
  cek('koreksi kosong = koordinat tidak tercatat',
    r.ok && r.json.dokumen.koordinat === null
    && r.json.dokumen.koordinat_teks === 'koordinat tidak tercatat');

  console.log('== Gerbang bukti: wawancara wajib, penjamin/RT-RW tidak menghalangi, foto lama sah ==');
  const B = await buatLitmas2027('Klien Gerbang Foto 270');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${B.litmasId}/bukti-pelaksanaan`, {},
    { foto_penjamin: { data: JPG, type: 'image/jpeg', nama: 'penjamin-b.jpg' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-b.pdf' } });
  cek('tanpa foto wawancara: bukti belum lengkap',
    r.ok && r.json.pelaksanaan.tahap !== 'BUKTI_LENGKAP'
    && r.json.pelaksanaan.checklist.find(c => c.kode === 'FOTO').selesai === 0,
    r.teks.slice(0, 300));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${B.litmasId}/bukti-pelaksanaan`, {},
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-lama-b.jpg' } });
  cek('foto pelaksanaan lama tetap sah + RT/RW kosong tidak menghalangi BUKTI_LENGKAP',
    r.ok && r.json.pelaksanaan.tahap === 'BUKTI_LENGKAP'
    && r.json.pelaksanaan.foto.jenis === 'Foto Bukti Pelaksanaan'
    && r.json.pelaksanaan.foto.koordinat === null
    && !r.json.pelaksanaan.foto_rt_rw,
    r.teks.slice(0, 300));
  const C = await buatLitmas2027('Klien Wawancara Saja 270');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${C.litmasId}/bukti-pelaksanaan`,
    { foto_wawancara_lat: '-6.19', foto_wawancara_lng: '106.79', foto_wawancara_sumber: 'MANUAL' },
    { foto_wawancara: { data: JPG, type: 'image/jpeg', nama: 'wawancara-c.jpg' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-c.pdf' } });
  cek('wawancara manual + surat saja = BUKTI_LENGKAP (penjamin/RT-RW menyusul boleh)',
    r.ok && r.json.pelaksanaan.tahap === 'BUKTI_LENGKAP'
    && r.json.pelaksanaan.foto_wawancara.koordinat.sumber === 'MANUAL');

  console.log('== Kompresi foto besar, koordinat tetap tercatat ==');
  const requireCjs = createRequire(import.meta.url);
  const sharp = requireCjs(path.join(akar, 'node_modules', 'sharp'));
  const fotoBesar = await sharp({ create: { width: 2400, height: 1800,
      channels: 3, background: { r: 90, g: 120, b: 160 } } })
    .jpeg({ quality: 92 }).toBuffer();
  const D = await buatLitmas2027('Klien Foto Besar 270');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${D.litmasId}/bukti-pelaksanaan`,
    { foto_wawancara_lat: '-6.2', foto_wawancara_lng: '106.8',
      foto_wawancara_sumber: 'GPS', foto_wawancara_waktu: '2026-12-22T01:20:00.000Z' },
    { foto_wawancara: { data: fotoBesar, type: 'image/jpeg', nama: 'wawancara-besar.jpg' } });
  const dokBesar = r.json && r.json.pelaksanaan.foto_wawancara;
  const unduh = await fetch(sv.base + dokBesar.download_url,
    { headers: { Cookie: penulis.cookie } });
  const metaBesar = await sharp(Buffer.from(await unduh.arrayBuffer())).metadata();
  cek('foto 2400px dikompres maks 1920px, format tetap JPEG',
    r.ok && unduh.ok && metaBesar.width <= 1920 && metaBesar.format === 'jpeg',
    JSON.stringify(metaBesar));
  cek('koordinat tetap tercatat sesudah kompresi (data tersendiri di DB)',
    dokBesar.koordinat && dokBesar.koordinat.lat === -6.2
    && dokBesar.koordinat.lng === 106.8 && dokBesar.koordinat.sumber === 'GPS');

  console.log('== Koordinat tidak bocor audit/publik ==');
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const auditTeks = dbUji.prepare('SELECT detail FROM audit_log').all()
    .map(x => x.detail || '').join(' | ');
  const aktTeks = dbUji.prepare('SELECT detail FROM aktivitas').all()
    .map(x => x.detail || '').join(' | ');
  dbUji.close();
  cek('audit + aktivitas tanpa nilai koordinat',
    !auditTeks.includes('106.8') && !auditTeks.includes('-6.2')
    && !aktTeks.includes('106.8') && !aktTeks.includes('-6.2'),
    (auditTeks + aktTeks).slice(0, 300));
  const publik = await fetch(sv.base + '/api/publik/statistik');
  const publikTeks = await publik.text();
  cek('endpoint publik tanpa koordinat',
    publik.ok && !publikTeks.includes('106.8') && !publikTeks.includes('koordinat'));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v2.70: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
