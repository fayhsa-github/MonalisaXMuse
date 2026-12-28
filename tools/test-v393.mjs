// Uji v3.93 — judul Assign Layanan mengikuti jenis layanan
// + tahap yang dipilih (Fayhsa 28 Des 2026 22:45 WIB).
// Wizard Registrasi + modal Ubah Assign; sebelum memilih
// judul polos; lampiran wajib tetap pertama sesudah jenis
// dipilih, sebelum Perkara & Program. Statis + fungsi murni
// diekstrak dari public/app.js, tanpa Playwright.
// Jalankan: node tools/test-v393.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { deteksiUsulanAssignV393, parseTeksSuratUsulanV303 } =
  require('../lib/baca-surat-usulan-v303.js');
import { execFileSync } from 'node:child_process';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const baca = readFileSync('lib/baca-surat-usulan-v303.js', 'utf8');

console.log('== Sintaks + versi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.93 satu sumber',
  app.includes("const APP_VERSION = 'v3.93';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);

// Ekstrak konstanta + helper apa adanya dari app.js.
function ambil(pola, nama) {
  const m = app.match(pola);
  if (!m) throw new Error('tidak ketemu: ' + nama);
  return m[0];
}
const kode = [
  ambil(/const TAHAP_LABEL = \{[^}]*\};/, 'TAHAP_LABEL'),
  ambil(/const LAYANAN_PER_TAHAP = \{[\s\S]*?\n\};/, 'LAYANAN_PER_TAHAP'),
  ambil(/const LAYANAN_PROGRAM = \{[\s\S]*?\n\};/, 'LAYANAN_PROGRAM'),
  ambil(/function judulAssignLayanan\(jenis, tahap, awalan\) \{[\s\S]*?\n\}/,
    'judulAssignLayanan'),
].join('\n');
const { judulAssignLayanan, LAYANAN_PER_TAHAP, TAHAP_LABEL } =
  new Function(kode + '; return { judulAssignLayanan, LAYANAN_PER_TAHAP, TAHAP_LABEL };')();

console.log('== Judul mengikuti pilihan ==');
cek('belum memilih: judul polos',
  judulAssignLayanan('', 'PASCA_AJUDIKASI') === 'Assign Layanan'
  && judulAssignLayanan(null, null) === 'Assign Layanan');
cek('jenis tidak dikenal: judul polos, tanpa istilah karangan',
  judulAssignLayanan('Layanan Karangan', 'PASCA_AJUDIKASI') === 'Assign Layanan');
const contoh = [
  ['Litmas Diversi', 'PRA_AJUDIKASI', 'Assign Layanan — Litmas Diversi (Pra-Ajudikasi)'],
  ['Litmas Sidang/Pengadilan', 'AJUDIKASI', 'Assign Layanan — Litmas Sidang/Pengadilan (Ajudikasi)'],
  ['Litmas PB', 'PASCA_AJUDIKASI', 'Assign Layanan — Litmas PB (Pasca-Ajudikasi)'],
  ['Pembimbingan PB', 'PASCA_AJUDIKASI', 'Assign Layanan — Pembimbingan PB (Pasca-Ajudikasi)'],
  ['Pembimbingan Latihan Kerja Anak', 'PASCA_AJUDIKASI',
    'Assign Layanan — Pembimbingan Latihan Kerja Anak (Pasca-Ajudikasi)'],
  ['Pendampingan Kepolisian', 'PRA_AJUDIKASI',
    'Assign Layanan — Pendampingan Kepolisian (Pra-Ajudikasi)'],
  ['Pidana Kerja Sosial', 'PASCA_AJUDIKASI',
    'Assign Layanan — Pidana Kerja Sosial (Pasca-Ajudikasi)'],
  ['Pidana Pengawasan', 'PASCA_AJUDIKASI',
    'Assign Layanan — Pidana Pengawasan (Pasca-Ajudikasi)'],
  ['After Care', 'PASCA_AJUDIKASI', 'Assign Layanan — After Care (Pasca-Ajudikasi)'],
];
for (const [jenis, tahap, harap] of contoh) {
  cek(`judul ${jenis}`, judulAssignLayanan(jenis, tahap) === harap,
    judulAssignLayanan(jenis, tahap));
}
cek('modal Ubah Assign memakai awalan Ubah',
  judulAssignLayanan('Pembimbingan PB', 'PASCA_AJUDIKASI', 'Ubah Assign Layanan')
    === 'Ubah Assign Layanan — Pembimbingan PB (Pasca-Ajudikasi)');
let semuaBenar = true;
for (const [tahap, daftar] of Object.entries(LAYANAN_PER_TAHAP)) {
  for (const jenis of daftar) {
    const j = judulAssignLayanan(jenis, tahap);
    if (!j.startsWith('Assign Layanan — ' + jenis)
      || !j.includes('(' + TAHAP_LABEL[tahap] + ')')) semuaBenar = false;
  }
}
cek('semua jenis existing: judul memuat jenis + tahap', semuaBenar);

console.log('== Wizard + modal + lampiran pertama ==');
cek('heading wizard dinamis dari helper satu sumber',
  app.includes("${esc(judulAssignLayanan(jenis, tahap))}") && app.indexOf('regWizLampiranPertamaHTML(jenis)') < app.indexOf('regWizPenerimaanHTML()', app.indexOf('regWizLampiranPertamaHTML(jenis)')));
cek('placeholder Pilih jenis layanan, tanpa bawaan diam-diam',
  app.includes('<option value="" ${jenis ? \'\' : \'selected\'}>Pilih jenis layanan</option>')
  && app.includes("const jenis = f.jenis || ''; // v3.93 belum memilih")
  && app.includes("const jenis = f.jenis || ''; // v3.93 pilihan eksplisit"));
cek('judul modal Ubah Assign dinamis',
  app.includes("openModal(judulAssignLayanan(f.jenis, f.tahap, 'Ubah Assign Layanan')"));
const iJenisWiz = app.indexOf('id="wLayananJenis"');
const iLampWiz = app.indexOf('${regWizLampiranPertamaHTML(jenis)}');
const iPerkaraWiz = app.indexOf('<div class="section-label">3. Perkara &amp; Program</div>',
  iLampWiz);
cek('wizard: lampiran pertama sebelum tahap/jenis + Perkara & Program',
  iJenisWiz > 0 && iLampWiz > 0 && iLampWiz < iJenisWiz && iPerkaraWiz > iJenisWiz,
  `${iJenisWiz}/${iLampWiz}/${iPerkaraWiz}`);
const iJenisModal = app.indexOf('id="uAssignJenis"');
const iLampModal = app.indexOf('Lampiran pertama — unggah dulu, dibaca isinya:');
const iPerkaraModal = app.indexOf('<div class="section-label">3. Perkara &amp; Program</div>',
  iLampModal);
cek('modal: lampiran pertama sebelum jenis + Perkara & Program',
  iJenisModal > 0 && iLampModal > 0 && iLampModal < iJenisModal && iPerkaraModal > iJenisModal,
  `${iJenisModal}/${iLampModal}/${iPerkaraModal}`);
cek('gerbang lampiran v3.86 tidak diubah teksnya',
  app.includes('Assign Layanan tidak bisa disimpan sampai lampiran lengkap'));


console.log('== Deteksi usulan dari isi surat (contoh samar) ==');
const deteksiContoh = [
  ['Surat permintaan penelitian kemasyarakatan Litmas PB dari Lapas Kelas I Contoh. Nomor: 12/2026',
    'litmas_pasca', 'Litmas PB'],
  ['Permintaan penelitian kemasyarakatan untuk diversi anak dari Kepolisian',
    'litmas_anak', 'Litmas Diversi'],
  ['Keputusan Menteri tentang pemberian Pembebasan Bersyarat kepada narapidana',
    'pembimbingan', 'Pembimbingan PB'],
  ['Surat Keputusan Cuti Bersyarat diterbitkan untuk klien contoh',
    'pembimbingan', 'Pembimbingan CB'],
  ['Putusan Pengadilan Negeri Contoh menjatuhkan pidana pelatihan kerja selama 4 bulan di Bapas bagi anak',
    'latihan_kerja_anak', 'Pembimbingan Latihan Kerja Anak'],
  ['Putusan hakim menjatuhkan pidana kerja sosial selama 120 jam',
    'kerja_sosial', 'Pidana Kerja Sosial'],
  ['Putusan pengadilan menjatuhkan pidana pengawasan selama 12 bulan',
    'pengawasan', 'Pidana Pengawasan'],
  ['Keputusan Kepala Bapas tentang program After Care klien contoh',
    'after_care', 'After Care'],
  ['Surat permintaan pendampingan anak dari Kepolisian Resor Contoh',
    'pendampingan', 'Pendampingan Kepolisian'],
];
for (const [teks, kelompok, jenis] of deteksiContoh) {
  const d = deteksiUsulanAssignV393(teks);
  cek(`deteksi ${jenis}`, d.kelompok === kelompok
    && d.jenis_layanan === jenis && d.yakin !== 'rendah',
    JSON.stringify(d));
}
const generik = deteksiUsulanAssignV393(
  'Surat permintaan penelitian kemasyarakatan dari Lapas Kelas I Contoh');
cek('Litmas generik: kelompok terbaca, jenis dipilih petugas',
  generik.kelompok === 'litmas_pasca' && !generik.jenis_layanan
  && generik.pilihan.includes('Litmas PB'), JSON.stringify(generik));
const asing = deteksiUsulanAssignV393('Undangan rapat koordinasi internal kantor');
cek('surat asing: tidak dikarang, yakin rendah',
  !asing.kelompok && !asing.jenis_layanan && asing.yakin === 'rendah');
const parse = parseTeksSuratUsulanV303(
  'KEPUTUSAN MENTERI\nPEMBEBASAN BERSYARAT\nNOMOR: SK-1 Tahun 2026', 'teks');
cek('parse surat membawa deteksi + clue bersama',
  parse.deteksi.jenis_layanan === 'Pembimbingan PB'
  && Array.isArray(parse.clue));

console.log('== Alur unggah dulu + koreksi manual ==');
cek('field wizard hanya tampil sesudah lampiran ada',
  app.includes('const adaLampiran = !!((REGW.lampiranUsulan || []).length')
  && app.includes('Unggah lampiran dulu.</b> Isian field tampil sesudah lampiran'));
cek('deteksi diterapkan ke tahap/jenis wizard',
  app.includes('REGW.layananForm.jenis = det.jenis_layanan;')
  && app.includes('deteksi: j.deteksi || null'));
cek('koreksi manual tidak membuang berkas terunggah',
  app.includes('function regWizGantiJenisManual(jenis)')
  && !app.includes("onchange=\"REGW.layananForm.jenis=this.value; REGW.layananForm.program=''; REGW.layananForm.jenisLitmas=''; regWizResetLampiranV386()"));
cek('pilihan jenis deteksi generik bisa diklik',
  app.includes('regWizPilihJenisDeteksi'));
cek('modal lampiran baru dibaca + deteksi + clue Pakai',
  app.includes('async function ubahAssignDokumenDipilih(input)')
  && app.includes('UBAH_ASSIGN.form.jenis = det.jenis_layanan;')
  && app.includes('function pakaiClueUbahAssign(field)'));
cek('berkas modal tersimpan melewati render ulang',
  app.includes('UBAH_ASSIGN.lampiran') && app.includes('daftarLampiranAssignHTML(u.lampiran'));
cek('pengawasan terdeteksi diarahkan menu Pengawasan',
  app.includes('pengawasannya dibuat lewat menu Pengawasan'));

console.log('== Anti-dobel field Assign (Fayhsa) ==');
cek('tidak ada field dobel surat/dasar hukum/SK after care/jenis penyerahan',
  !/id="wLayananNoSuratPermintaan"|id="wLayananTglSuratPermintaan"|id="wLayananNoSuratPelimpahan"|id="wDhNomor"|id="wDhTanggal"|id="wLayananSkAfterCare"|id="wJenisPenyerahan"/.test(app));
cek('lama pidana digabung vonis satu field',
  !app.includes("['lama_pidana', 'LamaPidana'") && app.includes('v.lama_pidana = v.vonis'));
cek('satu nomor surat masuk untuk permintaan/pelimpahan/dasar hukum/SK',
  app.includes("no_surat_permintaan: REGW.jenisPenyerahan === 'PELIMPAHAN'")
  && app.includes('body.no_sk_kepala = REGW.noSuratMasuk')
  && app.includes('REGW.dasarHukum.nomor = REGW.noSuratMasuk'));
cek('jenis penyerahan turunan jenis layanan, pelimpahan penanda khusus',
  app.includes('function jenisPenyerahanDariJenis') && app.includes('id="wPelimpahan"'));
cek('ringkasan klien+penjamin baca-saja wizard + modal',
  app.includes('ringkasanKlienPenjaminAssignHTML(k, REGW.penjamin)')
  && app.includes('tidak diisi lagi di sini'));
cek('clue surat menunjuk satu field surat masuk/vonis',
  baca.includes("target: 'wNoSuratMasuk'") && !baca.includes("target: 'wDhNomor'")
  && baca.includes("target: 'wLayananVonis'"));
console.log('== Lampiran lebih dari satu: utama + pendukung ==');
const server393 = readFileSync('server.js', 'utf8');
cek('input multiple wizard + modal, batas disebut UI',
  (app.match(/type="file" multiple/g) || []).length >= 2
  && app.includes('maks ${MAKS_LAMPIRAN_ASSIGN_V393} berkas, tiap berkas maks 10 MB')
  && app.includes('SK + lampiran daftar nama, atau surat permintaan + putusan'));
cek('daftar lampiran label peran + ukuran + hapus per berkas',
  app.includes('function daftarLampiranAssignHTML')
  && app.includes('Surat Usulan (utama)') && app.includes('Lampiran Pendukung')
  && app.includes('fmtUkuranBerkasV393') && app.includes('regWizHapusLampiran')
  && app.includes('ubahAssignHapusLampiran')
  && app.includes('regWizPeranLampiran') && app.includes('ubahAssignPeranLampiran'));
cek('unggah bertahap menambah, tidak mengganti daftar',
  app.includes('items.push({ file: berkas') && app.includes('[...((input && input.files) || [])]'));
cek('server maks 5 + peran + utama wajib kelompok benar',
  server393.includes('MAKS_LAMPIRAN_ASSIGN_V393 = 5')
  && server393.includes('lampiran pendukung saja tidak memenuhi lampiran wajib')
  && server393.includes('peran_lampiran'));
const kodeGabung = ambil(/function gabungBacaSuratV393\(items\) \{[\s\S]*?\n\}/,
  'gabungBacaSuratV393');
const { gabungBacaSuratV393 } = new Function(
  kodeGabung + '; return { gabungBacaSuratV393 };')();
const gabung = gabungBacaSuratV393([
  { peran: 'PENDUKUNG', baca: { clue: [
    { field: 'no_putusan', tampil: 'PUT-1' },
    { field: 'pasal', tampil: 'dari pendukung' }],
    deteksi: { kelompok: 'kerja_sosial', jenis_layanan: 'Pidana Kerja Sosial' } } },
  { peran: 'UTAMA', baca: { clue: [
    { field: 'pasal', tampil: 'dari utama' }],
    deteksi: { kelompok: 'litmas_pasca', jenis_layanan: 'Litmas PB' } } },
]);
cek('bacaan gabungan: utama dulu, pendukung melengkapi clue',
  gabung.deteksi.jenis_layanan === 'Litmas PB'
  && gabung.clue.find(c => c.field === 'pasal').tampil === 'dari utama'
  && gabung.clue.some(c => c.field === 'no_putusan'),
  JSON.stringify(gabung));

// ---------- sandbox server lampiran ganda ----------
const tidur393 = (ms) => new Promise(r => setTimeout(r, ms));
const akar393 = process.cwd();
function buatSandbox393() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v393-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar393, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar393, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar393, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar393, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar393, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankan393(dir) {
  const port = 35393 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v393-rahasia-sandbox', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
    await tidur393(500);
  }
  await tidur393(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur393(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login393(base, username, password) {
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
async function api393(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function unggah393(base, cookie, klienId, jenis, peran, nama) {
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 dummy uji v393 ' + nama],
    { type: 'application/pdf' }), nama);
  fd.append('jenis_layanan', jenis);
  fd.append('peran_lampiran', peran);
  const r = await fetch(`${base}/api/klien/${klienId}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox: 3 lampiran, hapus satu, gerbang ==');
const dir393 = buatSandbox393();
const sv393 = await jalankan393(dir393);
try {
  const reg = await login393(sv393.base, 'kasubsi_reg', 'reg123');
  const pk = await login393(sv393.base, 'fayhsa', 'fayhsa123');
  cek('login sandbox Registrasi + PK', reg.ok && pk.ok);
  const hariIni = new Date().toLocaleDateString('en-CA',
    { timeZone: 'Asia/Jakarta' });
  const dbPath = path.join(dir393, 'data', 'monalisa.db');
  const dbUji = new DatabaseSync(dbPath);
  dbUji.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKlien = () => {
    urut++;
    return Number(dbUji.prepare(`INSERT INTO klien
      (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,
       kategori,agama,jenis_program,pasal,asal,lama_pidana,
       tgl_mulai,tgl_akhir,pk_id,status,alamat)
      VALUES (?,?, 'Kota Samaran','1990-01-01','L','Dewasa','Islam','PB',
       '114','Lapas Samaran','-',?, '2027-12-22',?,'Aktif',
       'Jl. Samaran No. 5')`)
      .run(`0393${urut}/DW/XII/2026`, `Klien Samaran 393-${urut}`,
        hariIni, pk.id).lastInsertRowid);
  };
  const dokBaris = (id) => dbUji.prepare(
    'SELECT * FROM dokumen WHERE id=?').get(id);
  const hitungKed = (kid) => dbUji.prepare(
    'SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?').get(kid).c;

  // 1) Unggah 3: surat permintaan utama + putusan + daftar
  //    nama pendukung, assign menautkan ketiganya satu episode.
  const k1 = buatKlien();
  const u1 = await unggah393(sv393.base, reg.cookie, k1, 'Litmas PB', 'UTAMA', 'surat-permintaan.pdf');
  const u2 = await unggah393(sv393.base, reg.cookie, k1, 'Litmas PB', 'PENDUKUNG', 'putusan.pdf');
  const u3 = await unggah393(sv393.base, reg.cookie, k1, 'Litmas PB', 'PENDUKUNG', 'daftar-nama.pdf');
  cek('unggah 3 lampiran ber-peran tersimpan',
    u1.ok && u2.ok && u3.ok
    && dokBaris(u1.json.id).peran_lampiran === 'UTAMA'
    && dokBaris(u2.json.id).peran_lampiran === 'PENDUKUNG');
  const a1 = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k1}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      dokumen_usulan_lampiran: [
        { id: u1.json.id, peran: 'UTAMA' },
        { id: u2.json.id, peran: 'PENDUKUNG' },
        { id: u3.json.id, peran: 'PENDUKUNG' }] });
  cek('assign 3 lampiran tertaut episode yang sama',
    a1.ok && a1.json.kedudukan_id
    && [u1, u2, u3].every(u =>
      Number(dokBaris(u.json.id).kedudukan_id) === Number(a1.json.kedudukan_id)),
    `${a1.status} ${a1.teks.slice(0, 220)}`);

  // 2) Hapus satu dari daftar sebelum simpan: yang terkirim
  //    2, yang dihapus tidak tertaut.
  const k2 = buatKlien();
  const v1 = await unggah393(sv393.base, reg.cookie, k2, 'Litmas PB', 'UTAMA', 'surat.pdf');
  const v2 = await unggah393(sv393.base, reg.cookie, k2, 'Litmas PB', 'PENDUKUNG', 'putusan.pdf');
  const v3 = await unggah393(sv393.base, reg.cookie, k2, 'Litmas PB', 'PENDUKUNG', 'dihapus.pdf');
  const a2 = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k2}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      dokumen_usulan_lampiran: [
        { id: v1.json.id, peran: 'UTAMA' },
        { id: v2.json.id, peran: 'PENDUKUNG' }] });
  cek('hapus satu: 2 tertaut, yang dihapus tidak tertaut',
    a2.ok && Number(dokBaris(v1.json.id).kedudukan_id) === Number(a2.json.kedudukan_id)
    && Number(dokBaris(v2.json.id).kedudukan_id) === Number(a2.json.kedudukan_id)
    && !dokBaris(v3.json.id).kedudukan_id);

  // 3) Gerbang: pendukung saja tidak menggantikan utama.
  const k3 = buatKlien();
  const w1 = await unggah393(sv393.base, reg.cookie, k3, 'Litmas PB', 'PENDUKUNG', 'putusan-saja.pdf');
  const sebelum3 = hitungKed(k3);
  const a3 = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k3}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      dokumen_usulan_lampiran: [{ id: w1.json.id, peran: 'PENDUKUNG' }] });
  cek('pendukung saja ditolak, nol episode, berkas tidak dibuang',
    a3.status === 400 && a3.teks.includes('tidak memenuhi lampiran wajib')
    && hitungKed(k3) === sebelum3 && !!dokBaris(w1.json.id)
    && !dokBaris(w1.json.id).kedudukan_id,
    `${a3.status} ${a3.teks.slice(0, 220)}`);

  // 4) Utama kelompok salah + pendukung benar: ditolak
  //    jelas, tidak ada yang tertaut (atomik).
  const k4 = buatKlien();
  const x1 = await unggah393(sv393.base, reg.cookie, k4, 'Pembimbingan PB', 'UTAMA', 'sk.pdf');
  const x2 = await unggah393(sv393.base, reg.cookie, k4, 'Litmas PB', 'PENDUKUNG', 'putusan.pdf');
  const sebelum4 = hitungKed(k4);
  const a4 = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k4}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      dokumen_usulan_lampiran: [
        { id: x1.json.id, peran: 'UTAMA' },
        { id: x2.json.id, peran: 'PENDUKUNG' }] });
  cek('utama kelompok salah ditolak menyebut berkas, atomik',
    a4.status === 400 && a4.teks.includes('sk.pdf')
    && hitungKed(k4) === sebelum4
    && !dokBaris(x1.json.id).kedudukan_id
    && !dokBaris(x2.json.id).kedudukan_id,
    `${a4.status} ${a4.teks.slice(0, 260)}`);

  // 5) Maks 5 berkas.
  const a5 = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k4}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      dokumen_usulan_lampiran: [1, 2, 3, 4, 5, 6].map((n, i) =>
        ({ id: 900000 + n, peran: i === 0 ? 'UTAMA' : 'PENDUKUNG' })) });
  cek('lebih dari 5 lampiran ditolak menyebut batas',
    a5.status === 400 && a5.teks.includes('maks 5 berkas'),
    `${a5.status} ${a5.teks.slice(0, 200)}`);

  // 6) Ubah Assign dengan 2 lampiran baru utama+pendukung
  //    (episode Pendampingan yang belum berjalan).
  const k6 = buatKlien();
  const z1 = await unggah393(sv393.base, reg.cookie, k6, 'Pendampingan Kepolisian', 'UTAMA', 'surat-pendampingan.pdf');
  const a6awal = await api393(sv393.base, reg.cookie, 'POST',
    `/api/klien/${k6}/layanan`,
    { jenis_layanan: 'Pendampingan Kepolisian', tgl_mulai: hariIni,
      asal_permintaan: 'Polres Samaran',
      dokumen_usulan_lampiran: [{ id: z1.json.id, peran: 'UTAMA' }] });
  const y1 = await unggah393(sv393.base, reg.cookie, k6, 'Pendampingan Kejaksaan', 'UTAMA', 'surat-kejaksaan.pdf');
  const y2 = await unggah393(sv393.base, reg.cookie, k6, 'Pendampingan Kejaksaan', 'PENDUKUNG', 'putusan-kejaksaan.pdf');
  const a6 = await api393(sv393.base, reg.cookie, 'PUT',
    `/api/klien/${k6}/layanan/${a6awal.json.kedudukan_id}`,
    { jenis_layanan: 'Pendampingan Kejaksaan', tgl_mulai: hariIni,
      asal_permintaan: 'Kejaksaan Samaran', alasan: 'uji lampiran ganda',
      dokumen_usulan_lampiran: [
        { id: y1.json.id, peran: 'UTAMA' },
        { id: y2.json.id, peran: 'PENDUKUNG' }] });
  cek('ubah assign 2 lampiran baru tertaut episode sama',
    a6awal.ok && a6.ok
    && Number(dokBaris(y1.json.id).kedudukan_id) === Number(a6awal.json.kedudukan_id)
    && Number(dokBaris(y2.json.id).kedudukan_id) === Number(a6awal.json.kedudukan_id)
    && dokBaris(y2.json.id).peran_lampiran === 'PENDUKUNG',
    `${a6.status} ${a6.teks.slice(0, 260)}`);
  dbUji.close();
} finally {
  await sv393.berhenti();
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
