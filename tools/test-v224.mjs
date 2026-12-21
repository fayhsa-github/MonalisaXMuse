// Uji v2.24 — wajib lapor berikutnya dari terakhir tercatat +
// pengingat WhatsApp ke klien/penjamin: permintaan Fayhsa
// 20 Des 2026 00:20 WIB. Berikutnya = Hadir terakhir + 1 bulan;
// belum ada Hadir = tanggal register bisnis; register kosong =
// tgl_mulai. Geser hari libur v2.23 + batas tgl_akhir tetap.
// Pengingat satu pintu Profil 360 tab Jadwal, kalimat beda
// klien/penjamin, nomor klien kosong diisi lewat jalur existing,
// penjamin kosong jujur, gagal kirim jujur, audit/log tanpa
// nomor. Tambahan 20 Des 2026 00:29+00:30 WIB: nomor HP
// penjamin aktif kelihatan di Profil 360 (kosong jujur) dan
// Ringkasan Profil rapih user friendly (section + ikon +
// aksen warna, gelap/terang, HP/desktop). Tanpa Playwright; fixture anonim, DB sandbox segar,
// Fonnte mock (tidak ada WA asli). Jalankan dari root salinan
// uji: node tools/test-v224.mjs
import { readFileSync, writeFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
const dayjs = require('dayjs');
const fonnte = require('../lib/fonnte.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const skb = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const LIBUR = new Set([...(skb['2026'] || []), ...(skb['2027'] || [])].map(x => x.tanggal));
const hariKerja = (iso) => {
  const d = new Date(iso + 'T00:00:00');
  return d.getDay() !== 0 && d.getDay() !== 6 && !LIBUR.has(iso);
};
const geser = (iso) => {
  let d = new Date(iso + 'T00:00:00');
  const fmt = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  while (!hariKerja(fmt(d))) d.setDate(d.getDate() + 1);
  return fmt(d);
};
const tambahBulan = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(y, m - 1 + n, 1);
  const akhir = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(d, akhir));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const hariIni = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();
// Berikutnya rantai register/mulai: kejadian pertama >= hari ini.
const berikutRantai = (dasar) => {
  for (let n = 0; n < 240; n++) {
    const asli = tambahBulan(dasar, n);
    const tanggal = geser(asli);
    if (tanggal >= hariIni) return { tanggal, tanggal_asli: asli };
  }
  return null;
};

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/fonnte.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.24 di arsip sesudah v2.23, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.24') > arsip.indexOf('## Definisi v2.23')
  && arsip.indexOf('## Definisi v2.24') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: dasar tercatat/register/mulai + pengingat WA',
  agents.includes('Jadwal wajib lapor berikutnya dari terakhir tercatat')
  && agents.includes('Pengingat WhatsApp wajib lapor (v2.24)'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: satu definisi + satu pintu pengingat ==');
cek('satu kejadian turunan + dasar tunggal/massal + berikutnya',
  (srv.match(/function kejadianTurunanWajlap\(/g) || []).length === 1
  && (srv.match(/function dasarWajlapKlien\(/g) || []).length === 1
  && (srv.match(/function dasarWajlapMassal\(/g) || []).length === 1
  && (srv.match(/function wajibLaporBerikutnya\(/g) || []).length === 1);
cek('semua permukaan membaca rantai yang sama',
  srv.includes('kejadianTurunanWajlap(k, dari, sampai)')
  && srv.includes('kejadianTurunanWajlap(kk, dari, sampai)')
  && srv.includes('kejadianTurunanWajlap(kWajlap, dariKartu, sampaiKartu)')
  && srv.includes('tanggalTurunanWajlap(kWajlap, hariIni')
  && srv.includes('dasarWajlapMassal(aktifMentah)'));
cek('satu pintu aksi UI Profil 360 tab Jadwal (tombol + modal sekali)',
  (app.match(/openPengingatWajlapModal\(/g) || []).length >= 2
  && (app.match(/Kirim Pengingat Wajib Lapor/g) || []).length === 2
  && app.includes("boleh_kirim_pengingat_wajlap")
  && !app.includes('onclick="openPengingatWajlapModal(${j.klien_id})"'));
cek('endpoint pengingat gerbang sama update nomor HP + log tanpa nomor',
  srv.includes("app.post('/api/klien/:id/wajib-lapor/pengingat'")
  && srv.includes('bolehUpdateNoHpKlienV159(req.user, k)')
  && srv.includes('simpanTarget: false')
  && srv.includes("jenis: 'WAJIB_LAPOR'"));
cek('teks jangkar lama tersapu dari permukaan wajib lapor',
  !app.includes('turunan tanggal mulai pembimbingan')
  && !srv.includes('berjangkar tgl mulai ${fmtTglID(t.tgl_mulai)}'));

console.log('== Statis: nomor penjamin + Ringkasan rapih ==');
cek('penjamin Profil satu sumber aktif (ringkasan + cetak), Litmas hanya cadangan',
  (app.match(/= penjaminProfilDari\(k\);/g) || []).length === 2
  && app.includes('function penjaminAktifProfil(k)')
  && app.includes('return penjaminLitmasDari(k);'));
cek('nomor HP penjamin tampil, kosong jujur + jalan isi pintu existing',
  app.includes('<dt>No HP penjamin</dt>')
  && app.includes('<span class="ringkas-kosong">Belum ada nomor</span>')
  && app.includes('Lengkapi Nomor Penjamin')
  && app.includes('openUbahPenjaminModal(${k.id}, ${pen.penjamin_id})')
  && app.includes('<th>No HP Penjamin</th>')
  && app.includes("baris('No HP Penjamin', esc(pen.penjamin_telp || pen.penjamin_hp || 'Belum ada nomor'))")
  && !app.includes("baris('No telp'"));
cek('Ringkasan: 5 section berikon + aksen, grid sejajar, tanpa CDN/library baru',
  ['aksen-navy', 'aksen-emas', 'aksen-violet', 'aksen-hijau', 'aksen-biru']
    .every(a => app.includes(`seksiRingkas('${a.slice(6)}'`) && css.includes(`.ringkas-seksi.${a}`))
  && ["'user', 'Identitas'", "'shield', 'Penjamin'", "'gavel', 'Perkara'",
      "'clipboard', 'Program &amp; Pembimbingan'", "'clock', 'Tahapan Pidana'"]
    .every(x => app.includes(x))
  && app.includes('class="ringkasan-grid"') && app.includes('ringkas-ikon')
  && css.includes('.ringkasan-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px')
  && !/https?:\/\//.test(css.slice(css.indexOf('v2.24 — Ringkasan'))));
cek('Ringkasan rapih HP + gelap/terang: 1 kolom HP, aksen gelap tiap section, brand navy/emas',
  css.includes('@media(max-width:720px)')
  && css.includes('.ringkasan-grid{grid-template-columns:minmax(0,1fr);gap:12px}')
  && ['aksen-navy', 'aksen-emas', 'aksen-violet', 'aksen-hijau', 'aksen-biru']
    .every(a => css.includes(`html[data-tema="gelap"] .ringkas-seksi.${a}`))
  && css.includes('--aksen:#0B1F3A') && css.includes('--aksen:#C9A227')
  && css.includes('@media print'));
cek('tahap tidak berlaku tidak dirender: Program/Periode hanya Aktif Bimbingan',
  app.includes("const program = k.keaktifan === 'aktif' ? [")
  && app.includes("seksiRingkas('hijau', 'clipboard', 'Program &amp; Pembimbingan', program ?")
  && app.includes('const seksiRingkas = (aksen, ikon, judul, isi) => isi'));
{
  const awal = app.indexOf('function penjaminLitmasKosong(pen)');
  const blok = app.slice(awal, app.indexOf('function penjaminKosongHTML', awal));
  const f = new Function('fmtTgl', blok + '; return { penjaminAktifProfil, penjaminProfilDari };')(
    (x) => x);
  const aktifMenang = f.penjaminProfilDari({
    penjamin_aktif: { id: 9, nama: 'Penjamin Aktif Uji', hubungan: 'Istri', no_telp: '081200000009', status: 'Aktif' },
    penjamin: [{ id: 9, nama: 'Penjamin Aktif Uji', no_telp: '081200000009', status: 'Aktif' }],
    litmas: [{ penjamin_tertaut: { nama: 'Penjamin Lama Uji', no_telp: '081200000099' } }],
  });
  cek('unit penjamin profil: aktif menang atas tertaut Litmas lama (nomor tidak basi)',
    aktifMenang.penjamin_nama === 'Penjamin Aktif Uji'
    && aktifMenang.penjamin_telp === '081200000009'
    && aktifMenang.penjamin_id === 9 && aktifMenang.penjamin_aktif_profil === true,
    JSON.stringify(aktifMenang));
  const cadangan = f.penjaminProfilDari({ penjamin: [], litmas: [{ penjamin_ktp: '3201-uji' }] });
  const kosong = f.penjaminProfilDari({
    penjamin_aktif: { id: 10, nama: 'Penjamin Kosong Uji', no_telp: null, status: 'Aktif' }, penjamin: [] });
  cek('unit penjamin profil: tanpa aktif data sebagian tetap tampil, nomor kosong tetap kosong',
    cadangan.penjamin_ktp === '3201-uji' && kosong.penjamin_telp === null
    && f.penjaminAktifProfil({ penjamin: [{ id: 3, status: 'Tidak Aktif' }] }) === null);
}

cek('foto klien ikut dicetak: helper + Laporan Klien + kop laporan opt-in, surat resmi tanpa foto',
  app.includes('function fotoKlienCetakHTML(k)')
  && app.includes('print-klien-kepala') && app.includes('${fotoKlienCetakHTML(k)}<div class="print-klien-judul">')
  && (app.match(/kopKlienHTML\(k, \{ foto: true \}\)/g) || []).length === 2
  && app.includes('Belum ada foto') && app.includes('print-foto-placeholder'));
cek('foto cetak server Kartu/Orientasi: data URL embed + placeholder, layout flex utuh',
  srv.includes('function fotoKlienCetakHTML(k)')
  && (srv.match(/identitas-cetak/g) || []).length >= 3
  && srv.includes('data:${mime};base64,')
  && srv.includes('foto-placeholder') && srv.includes('object-fit:cover'));
cek('CSS foto cetak rapih + cetak terang + tidak terpotong halaman',
  css.includes('.print-foto-klien img{display:block;width:96px;height:96px;object-fit:cover')
  && css.includes('.print-foto-placeholder{width:96px;height:96px')
  && css.includes('.print-klien-kepala{break-inside:avoid'));

console.log('== Unit: rantai kejadian + template pesan ==');
{
  const awal = srv.indexOf('function geserWajlapKeHariKerjaBerikutnya');
  const blok = srv.slice(awal, srv.indexOf('// Dedupe', awal));
  const blokBulan = srv.slice(srv.indexOf('function tambahBulanKalender'),
    srv.indexOf('// Tahap bimbingan klien'));
  const parseTglISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const fmtTgl = (d) => !d || isNaN(d.getTime()) ? null
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtTglID = (iso) => new Date(String(iso).slice(0, 10) + 'T00:00:00')
    .toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const adalahHariKerja = (d) => d.day() !== 0 && d.day() !== 6 && !LIBUR.has(d.format('YYYY-MM-DD'));
  const f = new Function('dayjs', 'adalahHariKerja', 'parseTglISO', 'fmtTgl', 'fmtTglID',
    blokBulan + blok + '; return { kejadianTurunanWajlap, keteranganTurunanWajlap };')(
    dayjs, adalahHariKerja, parseTglISO, fmtTgl, fmtTglID);
  const kej = (k, dari, sampai) => f.kejadianTurunanWajlap(k, dari, sampai);

  const tercatat = kej({ tgl_mulai: '2026-01-15', tgl_akhir: '2028-01-15',
    wajlap_dasar: '2026-11-20', wajlap_dasar_jenis: 'tercatat' }, '2026-11-01', '2027-02-28');
  cek('tercatat: berikutnya Hadir terakhir +1 bulan, geser Minggu->Senin, rantai lanjut',
    JSON.stringify(tercatat.map(t => [t.tanggal, t.tanggal_asli, t.dasar_jenis]))
    === JSON.stringify([['2026-12-21', '2026-12-20', 'tercatat'],
      ['2027-01-20', '2027-01-20', 'tercatat'], ['2027-02-22', '2027-02-20', 'tercatat']]),
    JSON.stringify(tercatat));
  const register = kej({ tgl_mulai: '2026-06-15', tgl_akhir: '2028-06-15',
    wajlap_dasar: '2026-06-10', wajlap_dasar_jenis: 'register' }, '2026-06-01', '2026-09-30');
  cek('register: berjangkar tanggal register (bukan tgl_mulai), sebelum tgl_mulai tidak lahir',
    JSON.stringify(register.map(t => t.tanggal))
    === JSON.stringify(['2026-07-10', '2026-08-10', '2026-09-10']),
    JSON.stringify(register));
  const mulai = kej({ tgl_mulai: '2026-08-15', tgl_akhir: '2028-08-15' }, '2026-08-01', '2026-09-30');
  cek('mulai (fallback lama): jangkar tgl_mulai + geser libur v2.23 tetap',
    JSON.stringify(mulai.map(t => t.tanggal)) === JSON.stringify(['2026-08-18', '2026-09-15']),
    JSON.stringify(mulai));
  cek('batas tgl_akhir: geseran melewati akhir masa tidak dijadwalkan',
    kej({ tgl_mulai: '2026-01-15', tgl_akhir: '2026-08-17',
      wajlap_dasar: '2026-07-15', wajlap_dasar_jenis: 'tercatat' }, '2026-07-01', '2026-12-31').length === 0
    && kej({ tgl_mulai: '2026-01-15', tgl_akhir: '2026-08-18',
      wajlap_dasar: '2026-07-15', wajlap_dasar_jenis: 'tercatat' }, '2026-07-01', '2026-12-31')
      .map(t => t.tanggal).join() === '2026-08-18');
  cek('keterangan menyebut dasar tercatat + geseran',
    f.keteranganTurunanWajlap({}, tercatat[0]).includes('1 bulan dari wajib lapor terakhir')
    && f.keteranganTurunanWajlap({}, tercatat[0]).includes('digeser ke hari kerja berikutnya'));

  const dataPesan = { namaKlien: 'Klien Uji 224', namaPenjamin: 'Penjamin Uji 224',
    hubunganPenjamin: 'Istri', tanggalWajibLapor: '2026-12-21', tanggalAsli: '2026-12-20',
    namaBapas: 'Bapas Kelas I Jakarta Barat', alamatBapas: 'Jl. Palmerah Barat V No. 12',
    namaPk: 'PK Uji 224' };
  const keKlien = fonnte.renderPesanWajibLapor({ ...dataPesan, penerima: 'klien' });
  const kePenjamin = fonnte.renderPesanWajibLapor({ ...dataPesan, penerima: 'penjamin' });
  cek('pesan klien: sapaan klien + nama/tanggal/tempat/PK + catatan geser',
    keKlien.includes('Yth. Klien Uji 224') && keKlien.includes('21 Desember 2026')
    && keKlien.includes('Bapas Kelas I Jakarta Barat') && keKlien.includes('PK Uji 224')
    && keKlien.includes('digeser ke hari kerja berikutnya'));
  cek('pesan penjamin: sapaan penjamin + klien dijamin + minta mengingatkan/mendampingi, beda dari klien',
    kePenjamin.includes('Yth. Bapak/Ibu Penjamin Uji 224')
    && kePenjamin.includes('mengingatkan dan mendampingi')
    && kePenjamin.includes('Klien Uji 224') && kePenjamin !== keKlien
    && !kePenjamin.includes('jadwal wajib lapor Anda'));
  cek('pesan lewat: kalimat sudah lewat untuk dua penerima',
    fonnte.renderPesanWajibLapor({ ...dataPesan, penerima: 'klien', lewat: true }).includes('sudah lewat')
    && fonnte.renderPesanWajibLapor({ ...dataPesan, penerima: 'penjamin', lewat: true }).includes('belum tercatat hadir'));
}

// ---------- Sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v224-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32224 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v224',
    NODE_ENV: 'test', TZ: 'Asia/Jakarta', ...envTambahan };
  if (!('FONNTE_TOKEN' in envTambahan)) delete env.FONNTE_TOKEN;
  if (!('FONNTE_MOCK_MODE' in envTambahan)) delete env.FONNTE_MOCK_MODE;
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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
    const setCookie = typeof r.headers.getSetCookie === 'function'
      ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''];
    return { ok: r.ok, status: r.status,
      cookie: setCookie.map(c => String(c).split(';')[0]).join('; '),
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
const bacaCapture = (berkas) => existsSync(berkas)
  ? readFileSync(berkas, 'utf8').trim().split('\n').filter(Boolean).map(x => JSON.parse(x)) : [];

console.log('== Sandbox: berikutnya + permukaan + pengingat ==');
{
  const dir = buatSandbox();
  const capture = path.join(dir, 'capture-wa.jsonl');
  const envMock = { FONNTE_TOKEN: 'dummy-token-uji-v224', FONNTE_MOCK_MODE: 'sukses',
    FONNTE_MOCK_CAPTURE_FILE: capture };
  let sv = await jalankanServer(dir, envMock);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_uji224', password: 'uji12345', nama: 'PK Uji 224', peran: 'PK', seksi: 'BKD',
        nip: '199001012020012224', jabatan_fungsional: 'PK_MUDA' });
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_lain224', password: 'uji12345', nama: 'PK Lain 224', peran: 'PK', seksi: 'BKD',
        nip: '199001012020012225', jabatan_fungsional: 'PK_MUDA' });
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'kepala224', password: 'uji12345', nama: 'Kepala Uji 224', peran: 'KEPALA', seksi: 'UMUM',
        nip: '199001012020012226' });
    const pk = await login(sv.base, 'pk_uji224', 'uji12345');
    const pkLain = await login(sv.base, 'pk_lain224', 'uji12345');
    const kepala = await login(sv.base, 'kepala224', 'uji12345');
    cek('login Admin TU + PK + PK lain + Kepala', admin.ok && pk.ok && pkLain.ok && kepala.ok,
      `admin=${admin.status} pk=${pk.status} lain=${pkLain.status} kepala=${kepala.status}`);

    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    let urut = 0;
    const buatAktif = (nama, mulai, akhir, extra = {}) => {
      urut++;
      const kid = db.prepare(
        `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir,tgl_daftar,no_hp)
         VALUES (?,'Dewasa',?,?,'PB',?,'Pembimbingan',?,?,?,?)`)
        .run(nama, `REG-2026-224${urut}`, `PB.224${urut}/2026`, pk.id, mulai, akhir,
          extra.tgl_daftar || null, extra.no_hp || null).lastInsertRowid;
      db.prepare(
        `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
         VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kid, pk.id, mulai, akhir);
      return kid;
    };
    const hadir = (kid, tanggal, tautan = null) => db.prepare(
      `INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
       VALUES (?,'Wajib Lapor',?,'Hadir uji 224','Hadir',?)`).run(kid, tanggal, tautan || tanggal);
    const penjamin = (kid, nama, noTelp) => db.prepare(
      `INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status) VALUES (?,?, 'Istri',?,'Aktif')`)
      .run(kid, nama, noTelp).lastInsertRowid;

    const kA = buatAktif('Klien Uji 224 Tercatat', '2026-01-15', '2028-01-15',
      { tgl_daftar: '2026-01-10', no_hp: '081200000001' });
    hadir(kA, '2026-10-15'); hadir(kA, '2026-11-20');
    penjamin(kA, 'Penjamin Uji 224', '081200000009');
    // Foto fixture anonim 1x1 PNG (bukan foto asli) untuk cetak.
    const pngUji = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
    writeFileSync(path.join(dir, 'uploads', 'foto-uji-224.png'), pngUji);
    const fotoDokId = db.prepare(
      `INSERT INTO dokumen (klien_id,jenis,nama_asli,nama_file,ukuran,mime)
       VALUES (?,'Foto Klien','foto-uji.png','foto-uji-224.png',?,'image/png')`)
      .run(kA, pngUji.length).lastInsertRowid;
    db.prepare('UPDATE klien SET foto_dokumen_id=? WHERE id=?').run(fotoDokId, kA);
    db.prepare(`INSERT INTO orientasi (klien_id,tgl_orientasi,hak_dijelaskan,kewajiban_dijelaskan,larangan_dijelaskan,sanksi_dijelaskan,pernyataan_kesanggupan,saksi_penjamin,saksi_pk,no_kartu_pembimbingan)
      VALUES (?,'2026-01-15',1,1,1,1,1,'Penjamin Uji 224','PK Uji 224','KB-224-001')`).run(kA);
    const kR = buatAktif('Klien Uji 224 Register', '2026-06-15', '2028-06-15', { tgl_daftar: '2026-06-10' });
    const kM = buatAktif('Klien Uji 224 Mulai', '2026-06-15', '2028-06-15');
    const kE = buatAktif('Klien Uji 224 Akhir', '2026-01-15', '2026-08-17');
    hadir(kE, '2026-07-15');
    const kL = buatAktif('Klien Uji 224 Lewat', '2026-01-15', '2028-01-15', { no_hp: '081200000007' });
    hadir(kL, '2026-09-20');
    const kN = buatAktif('Klien Uji 224 NomorKosong', '2026-01-15', '2028-01-15');
    hadir(kN, '2026-11-18');
    const kP = buatAktif('Klien Uji 224 Penjamin', '2026-01-15', '2028-01-15');
    hadir(kP, '2026-11-19');
    penjamin(kP, 'Penjamin Uji 224P', '081200000003');
    const kQ = buatAktif('Klien Uji 224 PenjaminKosong', '2026-01-15', '2028-01-15',
      { no_hp: '081200000004' });
    hadir(kQ, '2026-11-19');
    penjamin(kQ, 'Penjamin Uji 224Q', null);
    const kS = buatAktif('Klien Uji 224 TanpaPenjamin', '2026-01-15', '2028-01-15',
      { no_hp: '081200000005' });
    hadir(kS, '2026-11-19');
    const kC = buatAktif('Klien Uji 224 Catat', '2026-01-15', '2028-01-15', { no_hp: '081200000006' });
    hadir(kC, '2026-11-20');
    db.close();

    const berikutA = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kA}/wajib-lapor-berikutnya`)).json || {};
    cek('berikutnya tercatat: 20 Nov +1 bulan, asli 20 Des Minggu digeser 21 Des',
      berikutA.tanggal === '2026-12-21' && berikutA.tanggal_asli === '2026-12-20'
      && berikutA.digeser === 1 && berikutA.dasar === '2026-11-20'
      && berikutA.dasar_jenis === 'tercatat', JSON.stringify(berikutA));
    const harapR = berikutRantai('2026-06-10');
    const berikutR = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kR}/wajib-lapor-berikutnya`)).json || {};
    cek('berikutnya register: rantai tanggal register, bukan tgl_mulai',
      berikutR.tanggal === harapR.tanggal && berikutR.tanggal_asli === harapR.tanggal_asli
      && berikutR.dasar === '2026-06-10' && berikutR.dasar_jenis === 'register',
      JSON.stringify({ berikutR, harapR }));
    const harapM = berikutRantai('2026-06-15');
    const berikutM = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kM}/wajib-lapor-berikutnya`)).json || {};
    cek('berikutnya fallback tgl_mulai bila register kosong',
      berikutM.tanggal === harapM.tanggal && berikutM.dasar_jenis === 'mulai',
      JSON.stringify({ berikutM, harapM }));
    const berikutE = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kE}/wajib-lapor-berikutnya`)).json || {};
    cek('batas tgl_akhir: geseran 18 Agu melewati akhir 17 Agu = tidak dijadwalkan',
      berikutE.tanggal === null && !!berikutE.pesan, JSON.stringify(berikutE));
    const berikutL = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kL}/wajib-lapor-berikutnya`)).json || {};
    cek('berikutnya tercatat sudah lewat tetap jatuh tempo (tidak dilompati)',
      berikutL.tanggal === '2026-10-20' && berikutL.lewat === 1, JSON.stringify(berikutL));

    const agendaDes = (await api(sv.base, pk.cookie, 'GET',
      '/api/agenda?dari=2026-12-01&sampai=2026-12-31')).json || [];
    const itemA = agendaDes.find(x => x.jenis === 'Wajib Lapor Bulanan'
      && x.klien_nama === 'Klien Uji 224 Tercatat');
    cek('Agenda: tanggal + dasar sama dengan berikutnya',
      !!itemA && itemA.tanggal === '2026-12-21' && itemA.tanggal_asli === '2026-12-20'
      && itemA.judul.includes('wajib lapor terakhir'), JSON.stringify(itemA));
    const semuaDes = (await api(sv.base, pk.cookie, 'GET',
      '/api/jadwal-semua?dari=2026-12-01&sampai=2026-12-31&jenis=Wajib%20Lapor')).json || [];
    const turA = semuaDes.find(x => Number(x.klien_id) === Number(kA) && x.turunan);
    cek('Pembimbingan: turunan sama + keterangan dasar tercatat',
      !!turA && turA.tanggal === '2026-12-21' && turA.wajlap_dasar_jenis === 'tercatat'
      && turA.keterangan.includes('1 bulan dari wajib lapor terakhir'), JSON.stringify(turA));
    const profilA = (await api(sv.base, pk.cookie, 'GET', '/api/klien/' + kA)).json || {};
    const jadA = (profilA.jadwal || []).find(j => j.turunan && j.tanggal === '2026-12-21');
    cek('Profil 360: turunan berikutnya sama + flag boleh kirim pengingat PK pemilik',
      !!jadA && profilA.boleh_kirim_pengingat_wajlap === true, JSON.stringify(jadA));
    const profilKepala = (await api(sv.base, kepala.cookie, 'GET', '/api/klien/' + kA)).json || {};
    cek('Profil 360 Kepala: tanpa flag kirim (baca-saja)',
      profilKepala.boleh_kirim_pengingat_wajlap === false);
    cek('nomor HP penjamin aktif tampil untuk PK pemilik + Kepala, satu sumber daftar',
      profilA.penjamin_aktif && profilA.penjamin_aktif.no_telp === '081200000009'
      && (profilA.penjamin || []).find(x => x.status === 'Aktif').no_telp === '081200000009'
      && profilKepala.penjamin_aktif.no_telp === '081200000009',
      JSON.stringify(profilA.penjamin_aktif));
    const profilLain = await api(sv.base, pkLain.cookie, 'GET', '/api/klien/' + kA);
    cek('PK lain membuka Profil klien orang lain ditolak 403 (nomor penjamin tidak bocor)',
      profilLain.status === 403 && !profilLain.teks.includes('081200000009'),
      `status=${profilLain.status}`);
    const profilQ = (await api(sv.base, pk.cookie, 'GET', '/api/klien/' + kQ)).json || {};
    cek('nomor penjamin kosong: API jujur null (UI menampilkan Belum ada nomor)',
      profilQ.penjamin_aktif && profilQ.penjamin_aktif.no_telp === null,
      JSON.stringify(profilQ.penjamin_aktif));
    const dash = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json || {};
    cek('Beranda: Jadwal hari ini turunan hanya hari kerja (sumber sama)',
      Array.isArray(dash.jadwalHariIni)
      && dash.jadwalHariIni.filter(j => j.turunan).every(j => hariKerja(j.tanggal))
      && !dash.jadwalHariIni.some(j => Number(j.klien_id) === Number(kA) && j.turunan
        && j.tanggal !== '2026-12-21'),
      JSON.stringify((dash.jadwalHariIni || []).map(j => [j.klien_nama, j.tanggal, j.turunan])));
    const kartuA = await api(sv.base, pk.cookie, 'GET',
      `/api/klien/${kA}/dokumen-pembimbingan?jenis=kartu`);
    cek('Kartu cetak: baris berikutnya 21 Des + teks dasar tercatat + tercatat apa adanya',
      kartuA.ok && kartuA.teks.includes('21 Desember 2026')
      && kartuA.teks.includes('1 bulan dari wajib lapor terakhir 20 November 2026')
      && kartuA.teks.includes('20 November 2026'), kartuA.teks.slice(0, 300));
    const oriA = await api(sv.base, pk.cookie, 'GET',
      `/api/klien/${kA}/dokumen-pembimbingan?jenis=orientasi`);
    cek('Orientasi cetak: jadwal mendatang rantai sama + teks dasar',
      oriA.ok && oriA.teks.includes('Jadwal Wajib Lapor')
      && oriA.teks.includes('1 bulan dari wajib lapor terakhir'), oriA.teks.slice(0, 200));
    cek('Kartu + Orientasi cetak memuat foto klien (data URL), tanpa nama file mentah, layout identitas utuh',
      kartuA.teks.includes('class="identitas-cetak"')
      && kartuA.teks.includes('data:image/png;base64,')
      && kartuA.teks.includes('alt="Foto Klien Uji 224 Tercatat"')
      && oriA.teks.includes('data:image/png;base64,')
      && !kartuA.teks.includes('foto-uji-224.png')
      && kartuA.teks.includes('Nomor registrasi') && kartuA.teks.includes('Wajib Lapor (otomatis'));
    const kartuR = await api(sv.base, pk.cookie, 'GET',
      `/api/klien/${kR}/dokumen-pembimbingan?jenis=kartu`);
    cek('belum ada foto: placeholder inisial + Belum ada foto, layout tetap utuh',
      kartuR.ok && kartuR.teks.includes('foto-placeholder')
      && kartuR.teks.includes('Belum ada foto')
      && !kartuR.teks.includes('data:image/')
      && kartuR.teks.includes('Nomor registrasi'), kartuR.teks.slice(0, 300));
    const kartuLain = await api(sv.base, pkLain.cookie, 'GET',
      `/api/klien/${kA}/dokumen-pembimbingan?jenis=kartu`);
    cek('PK lain cetak Kartu klien orang lain ditolak 403 (foto tidak bocor)',
      kartuLain.status === 403 && !kartuLain.teks.includes('data:image/'),
      `status=${kartuLain.status}`);

    console.log('== Pengingat WA (mock) + hak akses ==');
    const kirimA = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kA}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    let captureRows = bacaCapture(capture);
    const pesanA = captureRows[captureRows.length - 1] || {};
    cek('kirim ke klien: TERKIRIM, target nomor klien, isi nama/tanggal/Bapas/PK',
      kirimA.ok && kirimA.json.ok === true && kirimA.json.status === 'TERKIRIM'
      && pesanA.target === '6281200000001'
      && pesanA.message.includes('Klien Uji 224 Tercatat')
      && pesanA.message.includes('21 Desember 2026')
      && pesanA.message.includes('Bapas Kelas I Jakarta Barat')
      && pesanA.message.includes('PK Uji 224'), JSON.stringify({ kirimA: kirimA.json, pesanA }));
    const kirimLain = await api(sv.base, pkLain.cookie, 'POST', `/api/klien/${kA}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    const kirimKepala = await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kA}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    cek('PK lain + Kepala kirim pengingat ditolak 403',
      kirimLain.status === 403 && kirimKepala.status === 403,
      `lain=${kirimLain.status} kepala=${kirimKepala.status}`);
    const berikutKepala = await api(sv.base, kepala.cookie, 'GET', `/api/klien/${kA}/wajib-lapor-berikutnya`);
    cek('Kepala tetap bisa membaca berikutnya', berikutKepala.ok
      && berikutKepala.json.tanggal === '2026-12-21');

    const kirimNKosong = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kN}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    cek('nomor klien kosong: 400 berkode nomor_klien_kosong (jujur, tidak terkirim)',
      kirimNKosong.status === 400 && kirimNKosong.json.kode === 'nomor_klien_kosong',
      kirimNKosong.teks.slice(0, 200));
    const isiNomor = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kN}/no-hp`,
      { no_hp: '081200000002' });
    const kirimN = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kN}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    captureRows = bacaCapture(capture);
    cek('isi nomor lewat jalur existing lalu kirim: TERKIRIM ke nomor baru',
      isiNomor.ok && kirimN.json.status === 'TERKIRIM'
      && captureRows[captureRows.length - 1].target === '6281200000002',
      JSON.stringify({ isiNomor: isiNomor.json, kirimN: kirimN.json }));
    const gantiNomorA = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kA}/no-hp`,
      { no_hp: '081200000011' });
    cek('ganti nomor: nomor lama tersimpan sebagai riwayat',
      gantiNomorA.ok && (gantiNomorA.json.riwayat_no_hp || [])
        .some(r => r.no_hp === '081200000001' && r.label === 'Nomor lama'),
      JSON.stringify(gantiNomorA.json.riwayat_no_hp));
    const isiNomorLain = await api(sv.base, pkLain.cookie, 'PUT', `/api/klien/${kA}/no-hp`,
      { no_hp: '081200000012' });
    cek('PK lain isi nomor klien ditolak 403', isiNomorLain.status === 403,
      `status=${isiNomorLain.status}`);

    const kirimP = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kP}/wajib-lapor/pengingat`,
      { penerima: 'penjamin' });
    captureRows = bacaCapture(capture);
    const pesanP = captureRows[captureRows.length - 1] || {};
    cek('kirim ke penjamin: TERKIRIM, kalimat penjamin beda + minta mendampingi',
      kirimP.json.status === 'TERKIRIM' && pesanP.target === '6281200000003'
      && pesanP.message.includes('Yth. Bapak/Ibu Penjamin Uji 224P')
      && pesanP.message.includes('Klien Uji 224 Penjamin')
      && pesanP.message.includes('mengingatkan dan mendampingi')
      && !pesanP.message.includes('jadwal wajib lapor Anda'),
      JSON.stringify({ kirimP: kirimP.json, pesanP }));
    const kirimQ = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kQ}/wajib-lapor/pengingat`,
      { penerima: 'penjamin' });
    const kirimS = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kS}/wajib-lapor/pengingat`,
      { penerima: 'penjamin' });
    cek('penjamin kosong / belum ada: jujur berkode, tidak dikarang',
      kirimQ.status === 400 && kirimQ.json.kode === 'nomor_penjamin_kosong'
      && kirimS.status === 400 && kirimS.json.kode === 'penjamin_belum_ada',
      JSON.stringify({ q: kirimQ.json, s: kirimS.json }));

    const dobelManual = await api(sv.base, pk.cookie, 'POST', '/api/jadwal',
      { klien_id: kA, jenis: 'Wajib Lapor', tanggal: '2026-12-21', status: 'Terjadwal' });
    cek('manual Terjadwal pada tanggal berikutnya ditolak dobel rantai baru',
      dobelManual.status === 400 && dobelManual.json.error.includes('2026-12-21'),
      dobelManual.teks.slice(0, 200));
    const catatC = await api(sv.base, pk.cookie, 'POST', '/api/jadwal',
      { klien_id: kC, jenis: 'Wajib Lapor', tanggal: '2026-12-21', tanggal_turunan: '2026-12-21', status: 'Hadir' });
    const berikutC = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kC}/wajib-lapor-berikutnya`)).json || {};
    cek('catat Hadir tanggal geseran: tautan asli 20 Des, berikutnya bergeser dasar ke 21 Des +1 bulan',
      catatC.ok && catatC.json.tanggal_asli === '2026-12-20'
      && berikutC.dasar === '2026-12-21' && berikutC.tanggal === '2027-01-21',
      JSON.stringify({ catatC: catatC.json, berikutC }));

    const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const logRows = db2.prepare(
      `SELECT jenis,klien_id,target,status,tanggal FROM pengingat_log WHERE jenis='WAJIB_LAPOR' ORDER BY id`).all();
    const auditRows = db2.prepare(
      `SELECT aksi,modul,detail FROM audit_log WHERE jalur LIKE '%wajib-lapor/pengingat%'`).all();
    const aktRows = db2.prepare(
      `SELECT aksi,detail FROM aktivitas WHERE aksi LIKE 'Pengingat wajib lapor%'`).all();
    db2.close();
    cek('log pengingat: jenis WAJIB_LAPOR + klien, target nomor tidak disimpan',
      logRows.length >= 3 && logRows.every(r => r.target === null && r.klien_id),
      JSON.stringify(logRows));
    cek('audit + aktivitas pengingat tanpa nomor HP',
      auditRows.length >= 3 && aktRows.length >= 3
      && ![...auditRows, ...aktRows].some(r => /0812000000|6281200000/.test(JSON.stringify(r))),
      JSON.stringify({ auditRows, aktRows }));

    console.log('== Gagal kirim + belum aktif (restart mock) ==');
    await sv.berhenti();
    sv = await jalankanServer(dir, { ...envMock, FONNTE_MOCK_MODE: 'gagal' });
    const pkGagal = await login(sv.base, 'pk_uji224', 'uji12345');
    const kirimGagal = await api(sv.base, pkGagal.cookie, 'POST', `/api/klien/${kA}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    cek('gagal kirim dilaporkan jujur (ok:false, GAGAL, alasan)',
      kirimGagal.ok && kirimGagal.json.ok === false && kirimGagal.json.status === 'GAGAL'
      && !!kirimGagal.json.alasan, JSON.stringify(kirimGagal.json));
    await sv.berhenti();
    sv = await jalankanServer(dir, {});
    const pkNonaktif = await login(sv.base, 'pk_uji224', 'uji12345');
    const kirimNonaktif = await api(sv.base, pkNonaktif.cookie, 'POST', `/api/klien/${kA}/wajib-lapor/pengingat`,
      { penerima: 'klien' });
    cek('WhatsApp belum aktif: DILEWATI jujur, tidak pura-pura terkirim',
      kirimNonaktif.json.ok === false && kirimNonaktif.json.status === 'DILEWATI'
      && /belum aktif/i.test(kirimNonaktif.json.alasan || ''),
      JSON.stringify(kirimNonaktif.json));
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('== Migrasi log pengingat lama ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir, {});
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec(`DROP TABLE pengingat_log;
    CREATE TABLE pengingat_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      jenis TEXT NOT NULL CHECK (jenis IN ('PENUNJUKAN','DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT','ALIH_TUGAS','UJI')),
      litmas_id INTEGER, tugas_id INTEGER, pk_id INTEGER, target TEXT,
      status TEXT NOT NULL CHECK (status IN ('TERKIRIM','GAGAL','DILEWATI')),
      alasan TEXT, fonnte_id TEXT, respons TEXT, tanggal TEXT, pesan TEXT,
      kirim_ulang_dari_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')));
    INSERT INTO pengingat_log (jenis,status,tanggal) VALUES ('PENUNJUKAN','TERKIRIM','2026-12-01');`);
  db.close();
  sv = await jalankanServer(dir, {});
  try {
    const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const def = db2.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='pengingat_log'").get();
    const cols = db2.prepare('PRAGMA table_info(pengingat_log)').all().map(c => c.name);
    const lama = db2.prepare("SELECT COUNT(*) c FROM pengingat_log WHERE jenis='PENUNJUKAN'").get().c;
    db2.close();
    cek('migrasi v2.24: CHECK WAJIB_LAPOR + kolom klien_id, baris lama utuh',
      def.sql.includes("'WAJIB_LAPOR'") && cols.includes('klien_id') && lama === 1,
      JSON.stringify({ cols, lama }));
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\nHasil v2.24: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
