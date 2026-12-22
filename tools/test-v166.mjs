// Uji v1.66 — Alur Pelaksanaan Tugas PK + Anev Revisi + Sidang TPP
// (Fayhsa 15 Des 2026 19:22/19:26/19:27 WIB): Mulai wajib rencana
// tanggal, foto pelaksanaan + surat tugas Srikandi PDF wajib sebelum
// draft, draft memilih anev, revisi satu file aktif + versi di
// diskusi permanen, Layak membuka pendaftaran Sidang TPP ke jadwal
// Operator TPP (tutup otomatis/manual, buka lagi tercatat),
// keputusan per peserta dicatat operator, laporan hasil sidang.
// Gerbang baru hanya noreg >=2027; data lama tidak dikunci.
// Jalankan dari root salinan uji: node tools/test-v166.mjs
import { readFileSync, readdirSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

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

console.log('== Sintaks + versi + definisi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.66 di AGENTS.md sebelum Sebelum push, mencakup jadwal+keputusan+laporan sidang',
  agents.indexOf('## Definisi v1.66') >= 0
  && agents.indexOf('## Definisi v1.66') < agents.indexOf('## Sebelum push')
  && agents.includes('Jadwal + pendaftaran Sidang TPP')
  && agents.includes('Keputusan + laporan Sidang TPP')
  && agents.includes('Diskusi permanen'));
cek('UI: checklist langkah + modal Mulai rencana + Langkah Tugas + draft/revisi',
  app.includes('checklistTugasHTML') && app.includes('openMulaiTugasModal')
  && app.includes('openLangkahTugasModal') && app.includes('Rencana tanggal pelaksanaan')
  && app.includes('Surat tugas dari Srikandi (PDF') && app.includes('laporan Litmas draft'));
cek('UI sidang: jadwal operator + antrean pilih jadwal + keputusan operator + laporan',
  app.includes('Buat Jadwal Sidang TPP') && app.includes('openDaftarSidangModal')
  && app.includes('Submit Keputusan') && app.includes('Laporan Sidang')
  && app.includes('tutupBukaPendaftaran'));
cek('barcode: modul lokal + jsQR vendor + label surat di UI/langkah/dokumen',
  existsSync('lib/baca-barcode-pdf.js') && existsSync('lib/jsqr.js') && existsSync('lib/jsqr.LICENSE')
  && srv.includes('bacaBarcodePdf') && srv.includes('label_surat') && srv.includes('sumber_label')
  && app.includes('labelSuratDokumenHTML') && app.includes('Label surat')
  && agents.includes('barcode QR'));
cek('server: migrasi v1.66 + gerbang draft + diskusi permanen + jadwal/keputusan/laporan',
  srv.includes('function migrateV166') && srv.includes('rencana_tanggal_pelaksanaan')
  && srv.includes('Surat Tugas Srikandi') && srv.includes('Laporan Litmas Draft')
  && srv.includes('pendaftaran_dibuka_manual') && srv.includes('keputusan_dicatat_oleh')
  && srv.includes("/api/sidang/:id/laporan"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v166-'));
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
let portBerikut = 32666 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v166', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return {
    base,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  const pwDipakai = hasil.ok && hasil.body.user && hasil.body.user.must_change_password
    ? (await loginMentah(base, username, password)).ok ? password : password + 'X1' : password;
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: pwDipakai, baru: password + 'X1' }),
    });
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
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function unggah(base, cookie, url, fields, files) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields || {})) if (v !== undefined && v !== null) fd.append(k, String(v));
  for (const [k, f] of Object.entries(files || {})) {
    fd.append(k, new Blob([f.data], { type: f.type }), f.nama);
  }
  const r = await fetch(base + url, { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
// PDF teks sederhana yang bisa diekstrak pdf-parse.
function pdfTeks(baris) {
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const isi = 'BT /F1 12 Tf 50 800 Td ' + baris.map((b, i) => `${i ? '0 -18 Td ' : ''}(${esc(b)}) Tj`).join(' ') + ' ET';
  const objek = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objek.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`
    + offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
    + `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

// Matriks QR sintetis uji (dibuat sekali dari string uji, bukan data
// asli): tautan verifikasi + label berlabel Perihal/Tanggal.
const MATRIKS_QR_TAUTAN = ["111111101101111101010111101111111", "100000100010011001110000001000001", "101110101100010100010001101011101", "101110101001011101011100001011101", "101110101100000101000110001011101", "100000101111110011101010101000001", "111111101010101010101010101111111", "000000000011101001010110100000000", "001111110110100000101101010111101", "010100010100000101001010001100001", "001001110000100111111001010111111", "110101000100111011000010110000011", "001000111110011010000011110111110", "111001001000000000011000010000110", "110101101001010110010000110011100", "010011011011110000110111101001000", "111101100001010101101010010101010", "111000001000011011110010100001101", "001011111110100101010100011010001", "100100000101001111010000010000111", "110101100110010111001010111001010", "010000010101111100001011011110010", "010001101010001010101001000101101", "100000000101100011001101101100001", "001111111001010110011011111110101", "000000000001001111111101100011111", "111111101110011101110101101010100", "100000101100100111110001100010101", "101110101011101010111000111111010", "101110101101110101011011000110110", "101110101111010101110011011100010", "100000100011011000100011011110001", "111111100100110011010101110001000"];
const MATRIKS_QR_LABEL = ["111111101100110010100111101111111", "100000100010101111101100001000001", "101110101100111111101010101011101", "101110101101100010010010001011101", "101110101001001111011011101011101", "100000101111000000100110101000001", "111111101010101010101010101111111", "000000000111000001011010000000000", "001111110110110101100011110111101", "100110001000011011001011000001011", "000110110010100111111100000101001", "110101000111111011011101110101100", "110101111111110011101100101011001", "000011001111010110100000011011100", "001011111010100000000010001110110", "010110000010111110111100001011111", "110010110100101011100101010000000", "000000001000011010010100111010001", "011100100111101101110110111100110", "100010001101010101000100010101000", "100001100010010011101110011101110", "111111010001011101110111000101110", "100101100000100011011010111011111", "100010010101010001000101111101010", "001110111011011100001111111110101", "000000000111100000011000100011110", "111111101101011101000100101010010", "100000101110100010011010100011011", "101110101001101010001011111111001", "101110101111100110010101001100110", "101110101111011111010111001101110", "100000100001001001011111101011001", "111111100101110001000000010001000"];
// PDF teks + gambar QR tertanam FlateDecode DeviceRGB (bentuk yang
// sama dengan QR Srikandi/TCPDF) untuk uji dekode barcode lokal.
function pdfQr(baris, matriks) {
  const skala = 8, tenang = 4, n = matriks.length;
  const sisi = (n + tenang * 2) * skala;
  const piksel = Buffer.alloc(sisi * sisi * 3, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (matriks[y][x] !== '1') continue;
    for (let dy = 0; dy < skala; dy++) for (let dx = 0; dx < skala; dx++) {
      const px = (x + tenang) * skala + dx, py = (y + tenang) * skala + dy;
      const i = (py * sisi + px) * 3;
      piksel[i] = piksel[i + 1] = piksel[i + 2] = 0;
    }
  }
  const gambar = deflateSync(piksel);
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const isi = 'BT /F1 12 Tf 50 800 Td ' + baris.map((b, i) => `${i ? '0 -18 Td ' : ''}(${esc(b)}) Tj`).join(' ')
    + ' ET q 160 0 0 160 50 520 cm /Im1 Do Q';
  const objek = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << /Im1 6 0 R >> >> >>'),
    Buffer.from(`<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${sisi} /Height ${sisi} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${gambar.length} >>\nstream\n`), gambar, Buffer.from('\nendstream')]),
  ];
  const potongan = [Buffer.from('%PDF-1.4\n')];
  const offsets = [];
  let panjang = potongan[0].length;
  objek.forEach((o, i) => {
    offsets.push(panjang);
    const kepala = Buffer.from(`${i + 1} 0 obj\n`), kaki = Buffer.from('\nendobj\n');
    potongan.push(kepala, o, kaki);
    panjang += kepala.length + o.length + kaki.length;
  });
  const xref = panjang;
  potongan.push(Buffer.from(`xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`
    + offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
    + `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
  return Buffer.concat(potongan);
}
const JPG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xDB, 0, 67, 0, 8, 6, 6, 7, 6, 5, 8, 7, 7, 7, 9, 9, 8, 10, 12, 20, 13, 12, 11, 11, 12, 25, 18, 19, 15, 20, 29, 26, 31, 30, 29, 26, 28, 28, 32, 44, 39, 41, 39, 37, 38, 41, 40, 59, 52, 53, 52, 52, 52, 53, 55, 61, 62, 62, 62, 62, 62, 62, 62, 62, 62, 0xFF, 0xC0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0, 0xFF, 0xC4, 0, 31, 0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0xFF, 0xDA, 0, 8, 1, 1, 0, 0, 63, 0, 0xFB, 0xD2, 0x8A, 0x28, 3, 0xFF, 0xD9]);
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function geserHari(tgl, n) {
  const dt = new Date(tgl + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

console.log('== Sandbox DB segar: alur penuh 2027 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const penulis = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login peran seed', [admin, kepala, kasi, reg, penulis].every(x => x.ok && x.id));
  let nipN = 300;
  async function buatUser(username, nama, peran, jabatan = null, seksi = 'BKD') {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi, nip: '199001012020012' + String(++nipN).padStart(3, '0'), jabatan_fungsional: jabatan });
    if (!r.ok) throw new Error('buat user ' + username + ' gagal: ' + r.teks);
    return login(sv.base, username, 'uji12345');
  }
  // Penulis PK Pertama; pemeriksa PK Muda; PK lain; operator TPP.
  await api(sv.base, admin.cookie, 'PUT', `/api/users/${penulis.id}`,
    { jabatan_fungsional: 'PK_PERTAMA', seksi: 'BKD' });
  const pemeriksa = await buatUser('pemeriksa166', 'Pemeriksa Anev 166', 'PK', 'PK_MUDA');
  const pkLain = await buatUser('pk_lain166', 'PK Lain 166', 'PK', 'PK_MUDA');
  const opTpp = await buatUser('op_tpp166', 'Operator TPP 166', 'PK', 'PK_PERTAMA');
  const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
  const fungsiRows = Array.isArray(daftarFungsi) ? daftarFungsi : (daftarFungsi.fungsi || []);
  const opTppFungsiId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  cek('fungsi OPERATOR_TPP tersedia', !!opTppFungsiId);
  await api(sv.base, admin.cookie, 'POST', `/api/users/${opTpp.id}/fungsi`, { fungsi_id: opTppFungsiId });

  // Registrasi Litmas 2027 untuk penulis.
  async function buatLitmas2027(namaKlien, noPermintaanKhusus) {
    const k = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
    if (!k.ok) throw new Error('buat klien gagal: ' + k.teks);
    const r = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 166' });
    if (!r.ok) throw new Error('buat registrasi gagal: ' + r.teks);
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r.json.id}`, { klien_id: k.json.id });
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
      { registrasi_id: r.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
        jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 166', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-05',
        no_permintaan: noPermintaanKhusus || ('WP.10.PAS.8/PK.07.01/166/' + Math.floor(Math.random() * 900 + 100) + '/2027') });
    if (!assign.ok) throw new Error('assign Litmas gagal: ' + assign.teks);
    const litmasId = assign.json.litmas_id;
    const tugas = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: r.json.id,
        litmas_id: litmasId, jenis_tugas: 'Litmas PB' });
    if (!tugas.ok) throw new Error('tunjuk PK gagal: ' + tugas.teks);
    return { klienId: k.json.id, registrasiId: r.json.id, litmasId, tugasId: tugas.json.id };
  }
  const A = await buatLitmas2027('Klien Alur 166');
  cek('fixture Litmas 2027 + tugas penulis', !!A.litmasId && !!A.tugasId, JSON.stringify(A));
  const litA = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('status pelaksanaan awal BELUM_DIMULAI + checklist 7 langkah (v1.77 + kirim Srikandi)',
    litA.pelaksanaan && litA.pelaksanaan.tahap === 'BELUM_DIMULAI'
    && litA.pelaksanaan.checklist.length === 7, JSON.stringify(litA.pelaksanaan || {}).slice(0, 240));

  console.log('== Mulai + rencana tanggal ==');
  let r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`, { status: 'DIPROSES' });
  cek('Mulai tanpa rencana ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: geserHari(hariIni, -1) });
  cek('Mulai rencana lampau ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: '2027-13-40' });
  cek('Mulai rencana tidak valid ditolak 400', r.status === 400, r.teks.slice(0, 200));
  const rencana = geserHari(hariIni, 2);
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: rencana });
  cek('Mulai + rencana diterima, tahap PELAKSANAAN',
    r.ok && r.json.rencana_tanggal_pelaksanaan === rencana
    && r.json.pelaksanaan && r.json.pelaksanaan.tahap === 'PELAKSANAAN', r.teks.slice(0, 260));
  let mon = (await api(sv.base, kepala.cookie, 'GET', '/api/monitoring')).json;
  cek('Monitoring Kepala memuat tahap Pelaksanaan PK kasus ini',
    JSON.stringify(mon).includes('Pelaksanaan PK') || JSON.stringify(mon).includes('PELAKSANAAN_PK'),
    JSON.stringify(mon).slice(0, 200));

  console.log('== Gerbang bukti sebelum draft/selesai ==');
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`, { status: 'SELESAI' });
  cek('Tugas Selesai tanpa bukti ditolak 400', r.status === 400, r.teks.slice(0, 200));
  const draftPdf = pdfTeks(['LAPORAN PENELITIAN KEMASYARAKATAN', 'Draft versi satu']);
  const draftPdf2Awal = () => pdfTeks(['LAPORAN PENELITIAN KEMASYARAKATAN', 'Revisi dini']);
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: draftPdf, type: 'application/pdf', nama: 'draft-v1.pdf' } });
  cek('draft tanpa foto+surat ditolak 400', r.status === 400, r.teks.slice(0, 220));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { tanggal_pelaksanaan: hariIni },
    { surat_srikandi: { data: Buffer.from('bukan pdf'), type: 'application/pdf', nama: 'surat.pdf' } });
  cek('surat Srikandi bukan PDF sungguhan ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { tanggal_pelaksanaan: hariIni },
    { foto_bukti: { data: Buffer.from('bukan gambar'), type: 'image/jpeg', nama: 'foto.jpg' } });
  cek('foto bukan gambar ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { file: { data: Buffer.from('bukan gambar'), type: 'image/jpeg', nama: 'foto-palsu.jpg' } });
  cek('B: foto field file palsu (magic bytes) ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { surat_tugas: { data: Buffer.from('bukan pdf'), type: 'application/pdf', nama: 'surat-tugas.pdf' } });
  cek('B: surat tugas bertanda tangan palsu ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {},
    { surat_tugas: { data: pdfTeks(['SURAT TUGAS']), type: 'image/jpeg', nama: 'surat-tugas.jpg' } });
  cek('B: surat tugas isi PDF ber-mimetype JPG ditolak 400', r.status === 400, r.teks.slice(0, 200));
  const suratPdf = pdfTeks([
    'SURAT TUGAS', 'Nomor: WP.10.PAS.8/PK.07.01/166/2027',
    'Tanggal 2 Januari 2027 Perihal Surat tugas pelaksanaan Litmas uji Kepada: PK Uji',
    'Ditandatangani secara elektronik oleh Kepala Bapas',
    'Verifikasi: https://srikandi.arsip.go.id/verifikasi/166',
  ]);
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { tanggal_pelaksanaan: hariIni, lokasi: 'Lapas Uji' },
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-pelaksanaan.jpg' },
      surat_srikandi: { data: suratPdf, type: 'application/pdf', nama: 'surat-tugas-srikandi.pdf' } });
  cek('foto + surat Srikandi PDF diterima, nomor terbaca',
    r.ok && r.json.surat_terbaca && r.json.surat_terbaca.barcode_terbaca === true
    && String(r.json.surat_terbaca.nomor_surat || '').includes('WP.10.PAS.8'),
    r.teks.slice(0, 300));
  cek('label deskripsi+tanggal dari teks kop surat tersimpan (sumber teks surat)',
    r.json.surat_terbaca.deskripsi_surat === 'Surat tugas pelaksanaan Litmas uji'
    && r.json.surat_terbaca.tanggal_surat === '2027-01-02'
    && r.json.surat_terbaca.label_surat === 'Surat tugas pelaksanaan Litmas uji \u2022 2 Januari 2027'
    && r.json.surat_terbaca.sumber_label === 'teks surat'
    && r.json.surat_terbaca.barcode_qr_terbaca === false,
    JSON.stringify(r.json.surat_terbaca || {}).slice(0, 300));
  cek('tahap sesudah bukti lengkap BUKTI_LENGKAP',
    r.json.pelaksanaan && r.json.pelaksanaan.tahap === 'BUKTI_LENGKAP', r.teks.slice(0, 260));

  console.log('== Draft + pilih anev ==');
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`, {},
    { file: { data: draftPdf, type: 'application/pdf', nama: 'draft-v1.pdf' } });
  cek('draft pertama tanpa pemeriksa ditolak 400', r.status === 400, r.teks.slice(0, 220));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: penulis.id },
    { file: { data: draftPdf, type: 'application/pdf', nama: 'draft-v1.pdf' } });
  cek('draft pemeriksa diri sendiri ditolak', r.status === 400 || r.status === 403, r.teks.slice(0, 220));
  r = await unggah(sv.base, pkLain.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: draftPdf, type: 'application/pdf', nama: 'draft-v1.pdf' } });
  cek('draft oleh PK lain ditolak 403', r.status === 403, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: Buffer.from('bukan pdf'), type: 'application/pdf', nama: 'draft-palsu.pdf' } });
  cek('B: draft PDF palsu (magic bytes) ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: draftPdf, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', nama: 'draft-palsu.docx' } });
  cek('B: draft DOCX berisi PDF ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: draftPdf, type: 'application/pdf', nama: 'draft-v1.pdf' } });
  cek('draft v1 + pemeriksa pool sah diterima, tahap Anev',
    r.ok && r.json.versi === 1 && r.json.pelaksanaan.tahap === 'ANEV', r.teks.slice(0, 300));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`, {},
    { file: { data: draftPdf2Awal(), type: 'application/pdf', nama: 'draft-revisi-dini.pdf' } });
  cek('C: revisi draft sebelum putusan Perlu Perbaikan ditolak 400',
    r.status === 400 && /Perlu Perbaikan/.test(r.teks), r.teks.slice(0, 240));
  const tugasRows = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas?scope=saya')).json;
  const tugasA = (Array.isArray(tugasRows) ? tugasRows : tugasRows.rows || [])
    .find(t => Number(t.id) === Number(A.tugasId));
  cek('tugas tetap DIPROSES selama anev (checklist draft selesai)',
    tugasA && tugasA.status === 'DIPROSES' && tugasA.pelaksanaan
    && tugasA.pelaksanaan.versi_draft === 1, JSON.stringify(tugasA || {}).slice(0, 260));

  console.log('== Anev periksa + revisi satu file ==');
  r = await api(sv.base, pkLain.cookie, 'GET', `/api/litmas/${A.litmasId}/laporan-draft`);
  cek('PK lain download draft 403', r.status === 403, r.teks.slice(0, 160));
  r = await api(sv.base, pemeriksa.cookie, 'GET', `/api/litmas/${A.litmasId}/laporan-draft`);
  const draftV1Id = r.json && r.json.laporan_draft && r.json.laporan_draft.id;
  const unduhV1 = await api(sv.base, pemeriksa.cookie, 'GET', `/api/dokumen/${draftV1Id}/download`);
  cek('anev download draft v1', r.ok && r.json.laporan_draft.versi === 1
    && unduhV1.ok && unduhV1.teks.includes('%PDF'), r.teks.slice(0, 160));
  let diskusi = (await api(sv.base, pemeriksa.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`)).json;
  cek('diskusi mencatat versi 1 + pengunggah',
    diskusi.boleh_tulis === true
    && (diskusi.pesan || []).some(m => /versi 1/i.test(m.pesan || '')),
    JSON.stringify(diskusi).slice(0, 300));
  r = await api(sv.base, pkLain.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`);
  cek('PK lain baca diskusi 403', r.status === 403, r.teks.slice(0, 160));
  r = await api(sv.base, kepala.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`);
  cek('Kepala baca diskusi, tidak bisa tulis',
    r.ok && r.json.boleh_tulis === false && Array.isArray(r.json.pesan), r.teks.slice(0, 200));
  r = await api(sv.base, kepala.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`,
    { pesan: 'Kepala ikut menulis' });
  cek('Kepala tulis diskusi ditolak 403', r.status === 403, r.teks.slice(0, 160));
  // Klaim anev bila perlu (pool klaim existing).
  await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {});
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: '' });
  cek('Perlu Perbaikan tanpa catatan ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'POST', `/api/sidang/999999/klien`,
    { litmas_id: A.litmasId });
  cek('daftar sidang sebelum Layak/jadwal tidak ada ditolak', !r.ok, r.teks.slice(0, 200));
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: 'Perbaiki analisis risiko dan rekomendasi.' });
  cek('anev Perlu Perbaikan ber-catatan diterima', r.ok, r.teks.slice(0, 240));
  const draftPdf2 = pdfTeks(['LAPORAN PENELITIAN KEMASYARAKATAN', 'Revisi versi dua']);
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    { pemeriksa_id: pkLain.id },
    { file: { data: draftPdf2, type: 'application/pdf', nama: 'draft-v2.pdf' } });
  cek('revisi mengganti pemeriksa ditolak 400', r.status === 400, r.teks.slice(0, 220));
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${A.litmasId}/laporan-draft`, {},
    { file: { data: draftPdf2, type: 'application/pdf', nama: 'draft-v2.pdf' } });
  cek('revisi v2 ke anev sama diterima', r.ok && r.json.versi === 2, r.teks.slice(0, 260));
  const unggahan = readdirSync(path.join(dir, 'uploads'), { recursive: true }).map(String);
  cek('satu file draft aktif di disk terklasifikasi (v1 tidak menumpuk, v1.77)',
    unggahan.filter(f => /draft-v\d/.test(f)).length === 1
    && unggahan.some(f => f.includes('draft-v2')), unggahan.join(','));
  diskusi = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`)).json;
  cek('diskusi mencatat versi 1 dan 2 + siapa',
    (diskusi.pesan || []).some(m => /versi 1/i.test(m.pesan || ''))
    && (diskusi.pesan || []).some(m => /versi 2/i.test(m.pesan || '')),
    JSON.stringify((diskusi.pesan || []).map(m => m.pesan)).slice(0, 400));
  cek('revisi tanpa pilih anev lagi: history tetap pemeriksa sebelumnya, tanpa nama file (v1.80)',
    (diskusi.pesan || []).some(m => /versi 2/i.test(m.pesan || '')
      && (m.pesan || '').includes('kembali ke pemeriksa yang sama'))
    && !(diskusi.pesan || []).some(m => /draft-v[12]\.pdf/.test(m.pesan || '')),
    JSON.stringify((diskusi.pesan || []).map(m => m.pesan)).slice(0, 400));
  const detRevisi = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('timeline riwayat Anev tetap memuat revisi draft v2 (format pesan baru, v1.80)',
    (detRevisi.riwayat_anev || []).some(e => e.jenis === 'REVISI_DRAFT' && Number(e.versi) === 2),
    JSON.stringify(detRevisi.riwayat_anev || []).slice(0, 300));
  r = await api(sv.base, pemeriksa.cookie, 'GET', `/api/litmas/${A.litmasId}/laporan-draft`);
  const unduhV2 = await api(sv.base, pemeriksa.cookie, 'GET',
    `/api/dokumen/${r.json.laporan_draft.id}/download`);
  cek('anev download selalu versi aktif v2', r.ok && r.json.laporan_draft.versi === 2
    && unduhV2.ok && unduhV2.teks.includes('versi dua'), r.teks.slice(0, 200));

  console.log('== Layak + diskusi permanen ==');
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang.' });
  cek('anev Layak diterima', r.ok, r.teks.slice(0, 240));
  const litLayak = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('tahap sesudah Layak ANTRIAN_TPP',
    litLayak.pelaksanaan && litLayak.pelaksanaan.tahap === 'ANTRIAN_TPP',
    JSON.stringify(litLayak.pelaksanaan || {}).slice(0, 260));
  diskusi = (await api(sv.base, pemeriksa.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`)).json;
  cek('sesudah Layak riwayat tetap terbaca pemeriksa, baca-saja',
    Array.isArray(diskusi.pesan) && diskusi.boleh_tulis === false
    && (diskusi.pesan || []).length >= 3, JSON.stringify(diskusi).slice(0, 260));
  r = await api(sv.base, penulis.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`,
    { pesan: 'Menulis sesudah layak' });
  cek('tulis diskusi sesudah Layak ditolak 403', r.status === 403, r.teks.slice(0, 180));

  console.log('== Jadwal Sidang TPP operator + pendaftaran ==');
  const jadwalBody = { jenis_sidang: 'LITMAS', tanggal: geserHari(hariIni, 7),
    waktu: '09:00', tempat: 'Ruang Sidang TPP', keterangan: 'Sidang Litmas mingguan' };
  r = await api(sv.base, kepala.cookie, 'POST', '/api/sidang', jadwalBody);
  cek('Kepala buat jadwal ditolak 403 (baca-saja)', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, penulis.cookie, 'POST', '/api/sidang', jadwalBody);
  cek('PK buat jadwal ditolak 403', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', jadwalBody);
  cek('operator buat jadwal tanggal/waktu/tempat/keterangan',
    r.ok && r.json.id && !!r.json.pendaftaran_terbuka, r.teks.slice(0, 260));
  const jadwalId = r.json.id;
  for (const [nama, body] of [
    ['tanpa waktu', { jenis_sidang: 'GABUNGAN', tanggal: geserHari(hariIni, 7), tempat: 'Ruang TPP' }],
    ['tanpa tempat', { jenis_sidang: 'IZIN', tanggal: geserHari(hariIni, 7), waktu: '09:00' }],
    ['tanpa jenis', { tanggal: geserHari(hariIni, 7), waktu: '09:00', tempat: 'Ruang TPP' }],
    ['jenis tidak dikenal', { jenis_sidang: 'ANEH', tanggal: geserHari(hariIni, 7), waktu: '09:00', tempat: 'Ruang TPP' }],
  ]) {
    r = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', body);
    cek(`E: jadwal ${nama} ditolak 400`, r.status === 400, r.teks.slice(0, 200));
  }
  const jadwalList = (await api(sv.base, penulis.cookie, 'GET', '/api/sidang/jadwal')).json;
  cek('daftar jadwal terbaca PK + status pendaftaran',
    (jadwalList || []).some(j => Number(j.id) === Number(jadwalId) && j.pendaftaran_terbuka),
    JSON.stringify(jadwalList).slice(0, 260));
  r = await api(sv.base, pkLain.cookie, 'POST', `/api/sidang/${jadwalId}/klien`,
    { litmas_id: A.litmasId });
  cek('PK lain daftarkan Litmas orang lain 403', r.status === 403, r.teks.slice(0, 200));
  r = await api(sv.base, kepala.cookie, 'POST', `/api/sidang/${jadwalId}/klien`,
    { litmas_id: A.litmasId });
  cek('Kepala daftarkan peserta 403', r.status === 403, r.teks.slice(0, 180));
  const formDaftar = { litmas_id: A.litmasId, jenis_usulan: 'PB',
    asal_permohonan: 'Lapas Uji 166', rekomendasi: 'Layak PB dengan pengawasan',
    deskripsi_usulan: 'Usulan PB hasil Litmas', kelengkapan: 'Lengkap' };
  r = await api(sv.base, penulis.cookie, 'POST', `/api/sidang/${jadwalId}/klien`, formDaftar);
  cek('PK daftar Litmas sendiri lulus anev + form CSV diterima', r.ok, r.teks.slice(0, 260));
  const sidangKlienId = r.json && (r.json.id || r.json.sidang_klien_id);
  r = await api(sv.base, penulis.cookie, 'POST', `/api/sidang/${jadwalId}/klien`, formDaftar);
  cek('satu Litmas satu pendaftaran (dobel ditolak)', !r.ok, r.teks.slice(0, 200));
  const detailSidang = (await api(sv.base, kepala.cookie, 'GET', `/api/sidang/${jadwalId}`)).json;
  const peserta = (detailSidang.items || []).find(it => Number(it.litmas_id) === Number(A.litmasId));
  cek('detail sidang memuat peserta + form pendaftaran',
    !!peserta && peserta.jenis_usulan === 'PB' && peserta.kelengkapan === 'Lengkap',
    JSON.stringify(detailSidang).slice(0, 320));
  const pesertaId = peserta && peserta.id;
  mon = (await api(sv.base, kepala.cookie, 'GET', '/api/monitoring')).json;
  cek('Monitoring tahap Sidang TPP sinkron sesudah terdaftar',
    JSON.stringify(mon).includes('SIDANG_TPP') || JSON.stringify(mon).includes('Sidang TPP'),
    JSON.stringify(mon).slice(0, 200));

  console.log('== Tutup otomatis/manual + buka lagi ==');
  const B = await buatLitmas2027('Klien Jadwal 166');
  // B dianggap antrean lewat jalur anev penuh singkat tidak dipakai;
  // uji tutup/buka memakai jadwal baru + peserta A tidak bisa dobel,
  // jadi uji status pendaftaran pada jadwal kosong terpisah.
  r = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: geserHari(hariIni, -1), waktu: '09:00',
      tempat: 'Ruang Sidang TPP', keterangan: 'Jadwal lampau uji tutup otomatis' });
  cek('jadwal waktu lampau dibuat operator', r.ok, r.teks.slice(0, 220));
  const jadwalLampauId = r.json.id;
  cek('pendaftaran jadwal lampau tutup otomatis turunan waktu',
    !r.json.pendaftaran_terbuka
    && /otomatis/i.test(r.json.pendaftaran_label || ''), r.teks.slice(0, 280));
  r = await api(sv.base, penulis.cookie, 'POST', `/api/sidang/${jadwalLampauId}/pendaftaran/buka`, {});
  cek('PK buka lagi pendaftaran 403', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, opTpp.cookie, 'POST', `/api/sidang/${jadwalLampauId}/pendaftaran/buka`,
    { catatan: 'Penambahan peserta memungkinkan' });
  cek('operator buka lagi sesudah tutup otomatis, tercatat',
    r.ok && !!r.json.pendaftaran_terbuka, r.teks.slice(0, 280));
  r = await api(sv.base, opTpp.cookie, 'POST', `/api/sidang/${jadwalLampauId}/pendaftaran/tutup`,
    { catatan: 'Peserta cukup' });
  cek('operator tutup manual pendaftaran',
    r.ok && !r.json.pendaftaran_terbuka, r.teks.slice(0, 280));
  r = await api(sv.base, penulis.cookie, 'POST', `/api/sidang/${jadwalLampauId}/klien`,
    { litmas_id: B.litmasId });
  cek('daftar saat pendaftaran tutup ditolak', !r.ok, r.teks.slice(0, 220));

  console.log('== Keputusan peserta hanya operator + laporan ==');
  r = await api(sv.base, kepala.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: geserHari(hariIni, 7) });
  cek('Kepala catat keputusan 403', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: geserHari(hariIni, 7) });
  cek('PK penulis catat keputusan 403', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: hariIni });
  cek('A: keputusan sebelum waktu sidang tiba ditolak 400 + sebut Operator TPP',
    r.status === 400 && /Operator/.test(r.teks), r.teks.slice(0, 240));
  await api(sv.base, admin.cookie, 'POST', `/api/users/${penulis.id}/fungsi`,
    { fungsi_id: opTppFungsiId });
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: hariIni });
  cek('A: PK penulis ber-fungsi Operator TPP tetap tidak bisa catat keputusan kliennya 403',
    r.status === 403 && /[Pp]enulis/.test(r.teks), r.teks.slice(0, 240));
  await api(sv.base, admin.cookie, 'DELETE', `/api/users/${penulis.id}/fungsi/${opTppFungsiId}`);
  r = await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang/${jadwalId}`,
    { tanggal: geserHari(hariIni, -1), waktu: '09:00' });
  cek('operator geser jadwal ke waktu lampau (sidang sudah berlangsung)', r.ok, r.teks.slice(0, 200));
  r = await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Ditolak', tanggal_keputusan: hariIni, catatan_keputusan: '' });
  cek('Ditolak tanpa catatan/alasan ditolak 400', r.status === 400, r.teks.slice(0, 220));
  r = await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang-klien/${pesertaId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: hariIni,
      tindak_lanjut: 'Program Aktif', catatan_keputusan: 'Disetujui sidang dengan pengawasan.' });
  cek('operator catat keputusan Disetujui + tanggal + status sidang turunan',
    r.ok && r.json.keputusan === 'Disetujui' && !!r.json.status_sidang, r.teks.slice(0, 280));
  const detail2 = (await api(sv.base, kasi.cookie, 'GET', `/api/sidang/${jadwalId}`)).json;
  const peserta2 = (detail2.items || []).find(it => Number(it.id) === Number(pesertaId));
  cek('keputusan + tanggal keputusan terbaca pejabat',
    peserta2 && peserta2.keputusan === 'Disetujui'
    && peserta2.tanggal_keputusan === hariIni,
    JSON.stringify(peserta2 || {}).slice(0, 300));
  r = await api(sv.base, opTpp.cookie, 'GET', `/api/sidang/${jadwalId}/laporan`);
  cek('laporan per jadwal operator: kop + peserta + keputusan + ringkasan',
    r.ok && r.teks.includes('LAPORAN HASIL SIDANG TPP')
    && r.teks.includes('Klien Alur 166') && r.teks.includes('Disetujui')
    && r.teks.includes('Ringkasan'), r.teks.slice(0, 240));
  r = await api(sv.base, penulis.cookie, 'GET',
    `/api/sidang/${jadwalId}/laporan?sidang_klien_id=${pesertaId}&unduh=1`);
  cek('laporan per peserta PK terkait bisa diunduh/dicetak',
    r.ok && r.teks.includes('LAPORAN HASIL SIDANG TPP'), r.teks.slice(0, 200));
  r = await api(sv.base, pkLain.cookie, 'GET', `/api/sidang/${jadwalId}/laporan`);
  cek('PK lain laporan sidang ditolak 403', r.status === 403, r.teks.slice(0, 180));
  r = await api(sv.base, kepala.cookie, 'GET', `/api/sidang/${jadwalId}/laporan`);
  cek('Kepala baca laporan sidang', r.ok, r.teks.slice(0, 160));
  diskusi = (await api(sv.base, kasi.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`)).json;
  cek('diskusi permanen tetap terbaca pejabat sesudah sidang+keputusan',
    Array.isArray(diskusi.pesan) && diskusi.boleh_tulis === false
    && (diskusi.pesan || []).some(m => /versi 2/i.test(m.pesan || '')),
    JSON.stringify(diskusi).slice(0, 260));

  console.log('== Surat tidak terbaca jujur + data lama tidak dikunci ==');
  const C = await buatLitmas2027('Klien Surat Polos 166');
  const tugasC = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas?scope=saya')).json;
  const rowC = (Array.isArray(tugasC) ? tugasC : tugasC.rows || [])
    .find(t => Number(t.litmas_id) === Number(C.litmasId));
  await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${rowC.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${C.litmasId}/bukti-pelaksanaan`,
    { tanggal_pelaksanaan: hariIni },
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-c.jpg' },
      surat_srikandi: { data: pdfTeks(['Dokumen tanpa nomor dan tanpa barcode']),
        type: 'application/pdf', nama: 'surat-polos.pdf' } });
  cek('surat PDF tanpa nomor/barcode: diterima, tercatat tidak terbaca (tidak mengarang)',
    r.ok && r.json.surat_terbaca && !r.json.surat_terbaca.nomor_surat
    && r.json.surat_terbaca.barcode_terbaca === false
    && !r.json.surat_terbaca.label_surat,
    r.teks.slice(0, 300));

  console.log('== Barcode QR tertanam + label surat tugas ==');
  const D = await buatLitmas2027('Klien Barcode QR 166');
  const tugasD = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas?scope=saya')).json;
  const rowD = (Array.isArray(tugasD) ? tugasD : tugasD.rows || [])
    .find(t => Number(t.litmas_id) === Number(D.litmasId));
  await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${rowD.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${D.litmasId}/bukti-pelaksanaan`, {},
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-d.jpg' },
      surat_srikandi: { data: pdfQr([
        'SURAT TUGAS', 'Nomor: WP.10.PAS.8/PK.07.01/167/2027',
        'Tanggal 4 Januari 2027 Perihal Surat tugas pendampingan uji barcode Kepada: PK Uji',
      ], MATRIKS_QR_TAUTAN), type: 'application/pdf', nama: 'surat-qr-tautan.pdf' } });
  cek('QR tautan verifikasi didekode dari gambar PDF + label dari teks surat',
    r.ok && r.json.surat_terbaca.barcode_qr_terbaca === true
    && r.json.surat_terbaca.barcode_terbaca === true
    && r.json.surat_terbaca.tautan_verifikasi === 'https://srikandi.arsip.go.id/verifikasi/uji166'
    && r.json.surat_terbaca.deskripsi_surat === 'Surat tugas pendampingan uji barcode'
    && r.json.surat_terbaca.tanggal_surat === '2027-01-04'
    && r.json.surat_terbaca.sumber_label === 'teks surat',
    JSON.stringify(r.json.surat_terbaca || {}).slice(0, 320));
  cek('label surat tampil di checklist langkah tugas',
    r.json.pelaksanaan && r.json.pelaksanaan.surat_terbaca
    && r.json.pelaksanaan.surat_terbaca.label_surat === 'Surat tugas pendampingan uji barcode • 4 Januari 2027'
    && (r.json.pelaksanaan.checklist.find(c => c.kode === 'SURAT_SRIKANDI') || {}).keterangan
      === 'Surat tugas pendampingan uji barcode • 4 Januari 2027',
    JSON.stringify(r.json.pelaksanaan || {}).slice(0, 320));
  const profilD = (await api(sv.base, penulis.cookie, 'GET', `/api/klien/${D.klienId}`)).json;
  const dokSuratD = (profilD.dokumen || []).find(d => d.jenis === 'Surat Tugas Srikandi');
  cek('label surat tersimpan di dokumen (keterangan_baca) untuk tab Dokumen',
    !!dokSuratD && String(dokSuratD.keterangan_baca || '').includes('Surat tugas pendampingan uji barcode')
    && String(dokSuratD.keterangan_baca || '').includes('2027-01-04'),
    JSON.stringify(dokSuratD || {}).slice(0, 300));
  const E = await buatLitmas2027('Klien Barcode Label 166');
  const tugasE = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas?scope=saya')).json;
  const rowE = (Array.isArray(tugasE) ? tugasE : tugasE.rows || [])
    .find(t => Number(t.litmas_id) === Number(E.litmasId));
  await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${rowE.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${E.litmasId}/bukti-pelaksanaan`, {},
    { foto_bukti: { data: JPG, type: 'image/jpeg', nama: 'foto-e.jpg' },
      surat_srikandi: { data: pdfQr(['SURAT TUGAS', 'Nomor: WP.10.PAS.8/PK.07.01/168/2027'],
        MATRIKS_QR_LABEL), type: 'application/pdf', nama: 'surat-qr-label.pdf' } });
  cek('label deskripsi+tanggal dari isi barcode bila barcode memuatnya',
    r.ok && r.json.surat_terbaca.barcode_qr_terbaca === true
    && r.json.surat_terbaca.deskripsi_surat === 'Surat tugas uji barcode'
    && r.json.surat_terbaca.tanggal_surat === '2027-01-03'
    && r.json.surat_terbaca.label_surat === 'Surat tugas uji barcode • 3 Januari 2027'
    && r.json.surat_terbaca.sumber_label === 'barcode',
    JSON.stringify(r.json.surat_terbaca || {}).slice(0, 320));


  console.log('== Celah C: jalur lama anev sebelum draft + D: noreg aneh ==');
  const F = await buatLitmas2027('Klien Jalur Lama 166');
  r = await api(sv.base, penulis.cookie, 'POST', `/api/litmas/${F.litmasId}/anev/assign`,
    { pemeriksa_id: pemeriksa.id });
  cek('C: assign anev sebelum draft terunggah ditolak 400',
    r.status === 400 && /draft/.test(r.teks), r.teks.slice(0, 240));
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${F.litmasId}/anev/klaim`, {});
  cek('C: klaim anev sebelum draft terunggah ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'POST', `/api/litmas/${F.litmasId}/diskusi`,
    { pesan: 'Diskusi sebelum draft' });
  cek('C: tulis diskusi sebelum draft/pemeriksaan dimulai ditolak 403',
    r.status === 403, r.teks.slice(0, 200));

  const G = await buatLitmas2027('Klien Noreg Aneh 166', 'ANEH-TANPA-TAHUN/XYZ');
  const detailG = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${G.litmasId}`)).json;
  cek('D: noreg tahun tak terbaca + tugas berjalan tetap alur baru (tidak dianggap lulus)',
    detailG.anev_dianggap_lulus === 0
    && detailG.pelaksanaan && detailG.pelaksanaan.alur_baru === 1,
    JSON.stringify({ lulus: detailG.anev_dianggap_lulus, pel: detailG.pelaksanaan }).slice(0, 300));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${G.tugasId}`, { status: 'DIPROSES' });
  cek('D: Mulai noreg aneh tanpa rencana tetap ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${G.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: hariIni });
  cek('D: Mulai noreg aneh dengan rencana diterima', r.ok, r.teks.slice(0, 200));
  r = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${G.tugasId}`, { status: 'SELESAI' });
  cek('D: Selesai noreg aneh tanpa bukti/draft/Layak tetap ditolak 400',
    r.status === 400, r.teks.slice(0, 200));
  const H = await buatLitmas2027('Klien Noreg 2026 166', 'WP.10.PAS.8/PK.07.01/166/2026');
  const detailH = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${H.litmasId}`)).json;
  // v1.74 keputusan Fayhsa: episode tugas aktif 2026 alur penuh
  // normal (tidak lagi dianggap lulus); pasif tetap dianggap lulus.
  cek('D: noreg 2026 episode tugas aktif alur penuh (v1.74, tidak dianggap lulus)',
    detailH.anev_dianggap_lulus === 0
    && detailH.pelaksanaan && detailH.pelaksanaan.alur_baru === 1,
    JSON.stringify({ lulus: detailH.anev_dianggap_lulus }).slice(0, 200));

  console.log('== B: draft DOCX/DOC sungguhan diterima ==');
  const docxAsli = Buffer.concat([Buffer.from([0x50, 0x4B, 0x03, 0x04]), Buffer.alloc(64, 0)]);
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${E.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: docxAsli, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', nama: 'draft-uji.docx' } });
  cek('B: draft DOCX sungguhan (magic ZIP) diterima', r.ok && r.json.versi === 1, r.teks.slice(0, 240));
  const docAsli = Buffer.concat([Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]), Buffer.alloc(64, 0)]);
  r = await unggah(sv.base, penulis.cookie, `/api/litmas/${D.litmasId}/laporan-draft`,
    { pemeriksa_id: pemeriksa.id },
    { file: { data: docAsli, type: 'application/msword', nama: 'draft-uji.doc' } });
  cek('B: draft DOC sungguhan (magic OLE) diterima', r.ok && r.json.versi === 1, r.teks.slice(0, 240));

} finally {
  await sv.berhenti();
}
console.log(`\nHasil v1.66: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
