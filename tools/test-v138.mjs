// Uji v1.38 — Paket Perbaikan Profil 360 + versi di login (butir 1–5).
// Jalankan dari root salinan uji:  node tools/test-v138.mjs
// Butir 1 DIBANGUN penuh atas keputusan Fayhsa 13 Des 2026 10:26 WIB
// pilihan (a): tahap akhir selesai bertanggal lewat = Berakhir di
// semua hitungan. Uji ini mengunci angka DB terintegrasi: 200 klien
// tahap-akhir-selesai lewat + kedudukan episode Aktif tgl_akhir
// kosong, 199 tertutup turunan (Aktif 2.055→1.856, Berakhir
// 3.955→4.154), 1 ambigu (kedudukan PASCA lebih baru) masuk Data
// Perlu Perbaikan KEDUDUKAN, 18 di antaranya >1 kedudukan PASCA
// (17 riwayat lama bukan penghalang), dan 17 kedudukan PASCA Aktif
// tgl_akhir sudah lewat tampil Berakhir turunan. Server uji jalan di sandbox
// sementara (DB segar + salinan DB terintegrasi) — DB utama tidak
// disentuh, tidak ada panggilan keluar. Keluar 0 bila semua lulus.
// CATATAN visual: Chromium VM tidak bisa headless — layout HP baris
// kedudukan diverifikasi dari struktur DOM hasil render + CSS, bukan
// screenshot; cek visual di HP tetap perlu manusia.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const srv = readFileSync('server.js', 'utf8');

console.log('== Sintaks ==');
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check server.js', nodeCheck('server.js'));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Butir 5: versi di login, satu sumber ==');
const versiMatch = app.match(/const APP_VERSION = '(v\d+\.\d+(?:\.\d+)?)';/g) || [];
cek('APP_VERSION tepat satu definisi', versiMatch.length === 1, versiMatch.join(','));
cek('APP_VERSION = v1.45 (naik v1.45 perbaikan data)', app.includes("const APP_VERSION = 'v2.84';"));
cek('versi diisi ke [data-app-version]', app.includes("document.querySelectorAll('[data-app-version]')")
  && app.includes('el.textContent = APP_VERSION'));
cek('elemen versi ada di login + ganti password (2x)',
  (html.match(/class="versi" data-app-version/g) || []).length === 2);
cek('nomor versi tidak di-hardcode di index.html', !/v1\.38/.test(html));
cek('CSS .auth-v8 .versi ada + kosong disembunyikan (v1.90)',
  css.includes('.auth-v8 .versi{') && css.includes('.auth-v8 .versi:empty{display:none}'));
cek('footer tetap pendek tanpa versi (versi hanya di login)',
  html.includes('<footer class="app-foot"><b>MONALISA</b> <span class="foot-sep">•</span> Monitoring Evaluasi Kinerja Pelayanan Publik Bapas Jakarta Barat</footer>'));

console.log('== Butir 2: layout baris kedudukan ==');
cek('baris kedudukan memakai kedudukan-row/isi/judul/aksi',
  app.includes('class="list-row kedudukan-row"') && app.includes('class="grow kedudukan-isi"')
  && app.includes('class="kedudukan-judul"') && app.includes('class="btn-row kedudukan-aksi noprint"'));
cek('CSS kedudukan melipat + isi boleh menyusut',
  css.includes('.kedudukan-row{flex-wrap:wrap}')
  && css.includes('.kedudukan-isi{flex:1 1 260px;min-width:0;overflow-wrap:anywhere}'));
cek('CSS judul+badge melipat, badge boleh 2 baris',
  css.includes('.kedudukan-judul{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}')
  && css.includes('.kedudukan-judul .badge{white-space:normal;text-align:center}'));
cek('CSS HP: aksi jadi baris penuh di bawah isi',
  /@media\(max-width:640px\)\{\s*\.kedudukan-row\{flex-direction:column;gap:10px\}[\s\S]*?\.kedudukan-aksi\{margin-left:0;width:100%/.test(css));
cek('tombol Tutup/Arsipkan tetap ada di wadah aksi',
  app.includes('Tutup Kedudukan</button>') && app.includes("openArsipModal('layanan'"));

// Render baris kedudukan contoh screenshot: PB Aktif + badge Sedang
// dalam Pembimbingan + tombol Tutup + Arsipkan (Admin TU).
function ambilFungsi(sumber, awal, akhir) {
  const i = sumber.indexOf(awal); const j = sumber.indexOf(akhir, i);
  if (i < 0 || j < 0) throw new Error('potongan tidak ditemukan: ' + awal);
  return sumber.slice(i, j);
}
const escStub = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function buatKedudukanHTML(peranAdmin) {
  const kode = ambilFungsi(app, 'function kedudukanSectionHTML(k) {', '/* ---------- v1.34: Ubah Assign Layanan');
  const fn = new Function('esc', 'programLabel', 'fmtTgl', 'TAHAP_LABEL', 'DASAR_HUKUM_JENIS_LABEL',
    'bisaUbahAssignLayanan', 'bisaArsip', kode + '\nreturn kedudukanSectionHTML;');
  return fn(escStub, p => ({ PB: 'PB — Pembebasan Bersyarat' }[p] || p), d => d || '-',
    { PASCA_AJUDIKASI: 'Pasca-Ajudikasi' }, {}, () => false, () => peranAdmin);
}
const kContoh = {
  id: 7, nama: 'Klien Contoh', jenis_program: 'PB', no_sk: null, residivis_ganda: 0,
  kedudukan: [{
    id: 11, jenis: 'Pembimbingan', program: 'PB', status: 'Aktif', is_aktif_baru: 1,
    tahap_turunan: 'PASCA_AJUDIKASI', tgl_mulai: '2023-01-10', tgl_akhir: null, pk_nama: 'PK Contoh',
  }],
};
const kedHTML = buatKedudukanHTML(true)(kContoh);
cek('render kedudukan: judul+badge di kedudukan-judul',
  /kedudukan-judul"><b>Pembimbingan — PB — Pembebasan Bersyarat<\/b>\s*<span class="badge ">Aktif<\/span>\s*<span class="badge">Sedang dalam Pembimbingan<\/span><\/div>/.test(kedHTML), kedHTML.slice(0, 400));
cek('render kedudukan: tombol di kedudukan-aksi, bukan saudara badge',
  /kedudukan-aksi noprint">[\s\S]*Tutup Kedudukan<\/button>[\s\S]*Arsipkan<\/button><\/div><\/div>/.test(kedHTML));
cek('render kedudukan: meta tanggal/PK di dalam isi',
  kedHTML.includes('2023-01-10 s.d. - • PK: PK Contoh'));

console.log('== Butir 3: penjamin kosong jelas ==');
cek('helper penjaminLitmasKosong + penjaminKosongHTML ada',
  app.includes('function penjaminLitmasKosong(pen)') && app.includes('function penjaminKosongHTML(teks, sub)'));
cek('CSS kotak penjamin-kosong ada', css.includes('.penjamin-kosong{') && css.includes('.penjamin-kosong b{'));
const penKode = ambilFungsi(app, 'function penjaminLitmasKosong(pen) {', 'function tabBodyHTML');
const penFn = new Function('esc', penKode + '\nreturn { penjaminLitmasKosong, penjaminLitmasDari, penjaminKosongHTML };')(escStub);
cek('penjamin semua kosong -> kosong', penFn.penjaminLitmasKosong({}) === true
  && penFn.penjaminLitmasKosong(null) === true
  && penFn.penjaminLitmasKosong({ penjamin_nama: '  ', penjamin_ktp: '' }) === true);
cek('penjamin sebagian terisi -> tidak kosong',
  penFn.penjaminLitmasKosong({ penjamin_ktp: '123' }) === false
  && penFn.penjaminLitmasKosong({ penjamin_pernyataan: 1 }) === false);
cek('kotak kosong ber-role status + teks jelas',
  penFn.penjaminKosongHTML('Belum ada penjamin tercatat', 'Sub.')
    .includes('class="penjamin-kosong" role="status"><b>Belum ada penjamin tercatat</b>'));
// Minor verifikasi: penjamin sebagian tanpa nama (KTP/KK/alamat/
// pernyataan saja, 37 klien DB terintegrasi; 8 klien lain hanya
// hubungan/tempat-tgl-lahir/telp) harus terpilih dan tampil
// datanya — bukan 'Belum ada data penjamin tercatat'.
const penSebagian = penFn.penjaminLitmasDari({ litmas: [
  { penjamin_nama: null, penjamin_ktp: null },
  { penjamin_nama: null, penjamin_ktp: '3201-contoh', penjamin_alamat: 'Alamat contoh' },
] });
cek('penjamin sebagian tanpa nama: Litmas ber-KTP terpilih, tidak kosong',
  !!penSebagian && penSebagian.penjamin_ktp === '3201-contoh'
  && penFn.penjaminLitmasKosong(penSebagian) === false);
cek('penjamin hanya pernyataan: terpilih',
  (penFn.penjaminLitmasDari({ litmas: [{ penjamin_pernyataan: 1 }] }) || {}).penjamin_pernyataan === 1);
cek('penjamin hanya hubungan/telp/tempat-tgl-lahir: terpilih, tidak kosong',
  penFn.penjaminLitmasKosong({ penjamin_hubungan: 'Ibu' }) === false
  && penFn.penjaminLitmasKosong({ penjamin_telp: '0812-contoh' }) === false
  && penFn.penjaminLitmasKosong({ penjamin_tempat_tgl_lahir: 'Jakarta, 1 Jan 1980' }) === false
  && (penFn.penjaminLitmasDari({ litmas: [{}, { penjamin_telp: '0812-contoh' }] }) || {}).penjamin_telp === '0812-contoh');
cek('cadangan klien hanya hubungan/hp penjamin: tidak kosong',
  penFn.penjaminLitmasKosong({ penjamin_hubungan: 'Ayah', penjamin_hp: '0813-contoh' }) === false);
cek('Ringkasan + cetak menampilkan hubungan/tempat-tgl-lahir/telp penjamin sebagian',
  app.includes('<dt>Hubungan</dt><dd>${esc(pen.penjamin_hubungan)}</dd>')
  && app.includes("baris('Hubungan', esc(pen.penjamin_hubungan))")
  && app.includes("baris('No HP Penjamin', esc(pen.penjamin_telp || pen.penjamin_hp || 'Belum ada nomor'))"));
cek('penjamin benar-benar kosong: tidak ada yang terpilih',
  penFn.penjaminLitmasDari({ litmas: [{}, { penjamin_nama: '  ' }] }) === null
  && penFn.penjaminLitmasDari({}) === null);
cek('Ringkasan + cetak memilih penjamin lewat penjaminProfilDari v2.24: aktif satu sumber, Litmas cadangan (bukan penjamin_nama saja)',
  (app.match(/= penjaminProfilDari\(k\);/g) || []).length === 2
  && !app.includes('.find(l => l.penjamin_nama)'));
cek('cetak penjamin menampilkan No KTP/KK (data sebagian terlihat)',
  app.includes("baris('No KTP', esc(pen.penjamin_ktp || '-'))")
  && app.includes("baris('No KK', esc(pen.penjamin_kk || '-'))"));
cek('Ringkasan memakai kotak kosong penjamin + jalan isi existing',
  app.includes("penjaminKosongHTML('Belum ada penjamin tercatat'"));
cek('cetak laporan penjamin kosong tertulis jelas',
  app.includes("penjaminLitmasKosong(pen) && !(penAktif && (penAktif.kelurahan || penAktif.kecamatan)) ? '<p class=\"muted\">Belum ada data penjamin tercatat.</p>'"));
// Render bagian Penjamin: kosong / tidak ada aktif / ada aktif.
function buatPenjaminHTML(peranReg) {
  const kode = ambilFungsi(app, 'function penjaminSectionHTML(k) {', 'function tugasSectionHTML');
  const fn = new Function('esc', 'can', 'bisaArsip', 'penjaminKosongHTML', kode + '\nreturn penjaminSectionHTML;');
  return fn(escStub, () => peranReg, () => false, penFn.penjaminKosongHTML);
}
const pjKosong = buatPenjaminHTML(true)({ id: 7, penjamin: [] });
cek('bagian Penjamin kosong: kotak jelas + tombol tambah (Registrasi)',
  pjKosong.includes('Belum ada penjamin tercatat') && pjKosong.includes('+ Tambah Penjamin')
  && !pjKosong.includes('<table>'));
const pjTidakAktif = buatPenjaminHTML(false)({
  id: 7, penjamin: [{ id: 1, nama: 'Penjamin Contoh', hubungan: 'Ibu', status: 'Tidak Aktif' }],
});
cek('bagian Penjamin tanpa aktif: peringatan jelas + tabel riwayat tetap',
  pjTidakAktif.includes('Tidak ada penjamin aktif') && pjTidakAktif.includes('Penjamin Contoh')
  && !pjTidakAktif.includes('+ Tambah Penjamin'));
const pjAktif = buatPenjaminHTML(false)({
  id: 7, penjamin: [{ id: 1, nama: 'Penjamin Contoh', hubungan: 'Ibu', status: 'Aktif' }],
});
cek('bagian Penjamin ada aktif: tanpa kotak kosong',
  !pjAktif.includes('penjamin-kosong') && pjAktif.includes('Penjamin Contoh'));

console.log('== Butir 4: gerbang fase + peran checklist/tolak ==');
const faseKode = ambilFungsi(app, 'function faseRegistrasiAwal(k) {', 'function checklistSectionHTML');
const fase = new Function(faseKode + '\nreturn faseRegistrasiAwal;')();
const kasusFase = [
  ['klien baru belum aktif', { keaktifan: 'belum_aktif', status: 'Registrasi' }, true],
  ['klien baru wizard PB (cermin Pembimbingan, belum terdaftar)', { keaktifan: 'belum_aktif', status: 'Pembimbingan' }, true],
  ['Litmas saja', { keaktifan: 'litmas_saja', status: 'Litmas' }, true],
  ['registrasi DITERIMA', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'DITERIMA' }] }, true],
  ['registrasi VERIFIKASI_DOKUMEN', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'VERIFIKASI_DOKUMEN' }] }, true],
  ['sedang pembimbingan (aktif)', { keaktifan: 'aktif', status: 'Registrasi' }, false],
  ['berakhir', { keaktifan: 'berakhir', status: 'Selesai' }, false],
  ['bebas murni (keaktifan berakhir)', { keaktifan: 'berakhir', status: 'Litmas' }, false],
  ['status Ditolak', { keaktifan: 'belum_aktif', status: 'Ditolak' }, false],
  ['noreg lama PB (terdaftar, belum aktif)', { keaktifan: 'belum_aktif', no_register_lama: 'PB.D/16/XI/2026-501' }, false],
  ['noreg lama ASS (terdaftar)', { keaktifan: 'belum_aktif', no_register_lama: 'ASS.1/2026' }, false],
  ['noreg lama DIVERSI (Litmas, bukan pembimbingan)', { keaktifan: 'belum_aktif', no_register_lama: 'DIVERSI.1/2026' }, true],
  ['registrasi TERDAFTAR', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'TERDAFTAR' }] }, false],
  ['registrasi PK_DITUGASKAN', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'PK_DITUGASKAN' }] }, false],
  ['registrasi SELESAI', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'SELESAI' }] }, false],
  ['registrasi terakhir DITOLAK', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'DITOLAK' }] }, false],
  ['registrasi baru sesudah ditolak lama', { keaktifan: 'belum_aktif', registrasi_terkait: [{ tahap: 'DITERIMA' }, { tahap: 'DITOLAK' }] }, true],
  ['kedudukan is_aktif_baru', { keaktifan: 'belum_aktif', kedudukan: [{ is_aktif_baru: 1 }] }, false],
  ['klien kosong', null, false],
];
for (const [nama, k, harap] of kasusFase) {
  cek(`fase: ${nama} -> ${harap ? 'awal' : 'lewat'}`, fase(k) === harap, `=${fase(k)}`);
}
// Render checklist per fase x peran.
function buatChecklistHTML(peranReg) {
  const kode = ambilFungsi(app, 'function faseRegistrasiAwal(k) {', 'async function updateChecklistStatus');
  const fn = new Function('esc', 'can', 'CHECKLIST_SAH', 'checklistItemsFor',
    kode + '\nreturn checklistSectionHTML;');
  return fn(escStub, () => peranReg, ['Nomor surat'], () => ['Surat pengantar']);
}
const kAwal = { id: 7, keaktifan: 'belum_aktif', status: 'Registrasi', kategori: 'Dewasa', checklist: [] };
const kAktif = { id: 8, keaktifan: 'aktif', status: 'Registrasi', no_register_lama: 'PB.D/1/I/2026-1', kategori: 'Dewasa', checklist: [] };
const chkRegAwal = buatChecklistHTML(true)(kAwal);
cek('fase awal + Registrasi: checklist + dropdown + tolak tampil',
  chkRegAwal.includes('Checklist Verifikasi Surat') && chkRegAwal.includes('<select')
  && chkRegAwal.includes('Tolak Pendaftaran (tertulis)'));
const chkPkAwal = buatChecklistHTML(false)(kAwal);
cek('fase awal + PK: checklist read-only, tanpa dropdown/tolak',
  chkPkAwal.includes('Checklist Verifikasi Surat') && !chkPkAwal.includes('<select')
  && !chkPkAwal.includes('Tolak Pendaftaran'));
cek('fase pembimbingan + Registrasi: blok tidak tampil sama sekali',
  buatChecklistHTML(true)(kAktif) === '');
cek('fase pembimbingan + PK: blok tidak tampil sama sekali',
  buatChecklistHTML(false)(kAktif) === '');
cek('gerbang peran v1.27.1 utuh (canReg 4 peran)',
  app.includes("const canReg = can(['KASUBSI_REGISTRASI', 'KEPALA', 'KASI', 'ADMIN_TU']);"));
cek('server: helper fase + gerbang 409 checklist & penolakan',
  srv.includes('function faseRegistrasiAwalKlien(k)')
  && (srv.match(/if \(!faseRegistrasiAwalKlien\(k\)\) return res\.status\(409\)/g) || []).length === 2);
cek('server: gerbang peran penolakan utuh',
  srv.includes("requireMatrix('klien', 'buat', 'KASUBSI_REGISTRASI', 'KEPALA', 'KASI', 'ADMIN_TU')"));
// Minor verifikasi: subkueri PASCA-lebih-baru (kh3) di cermin
// rekonsiliasi wajib menyaring arsip_pada seperti server.js —
// kedudukan terarsip tidak boleh jadi penghalang penutupan turunan.
const rek = readFileSync('tools/rekonsiliasi-status.mjs', 'utf8');
cek('cermin rekonsiliasi: kh3 PASCA-lebih-baru menyaring arsip_pada seperti server',
  srv.includes('kh3.id <> ${kh}.id AND kh3.arsip_pada IS NULL')
  && rek.includes("${arsipKhSQL('kh3') ? ' AND kh3.arsip_pada IS NULL' : ''}"));

// ---------- Sandbox server ----------
const akar = process.cwd();
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v138-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  if (existsSync(path.join(akar, 'hari-libur-skb-2026-2027.json'))) {
    cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  }
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32138 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v138', NODE_ENV: 'test' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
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
  return {
    base, anak, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie || '' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

const sandbox = buatSandbox(null);
try {
  console.log('== Server sandbox: gerbang fase API ==');
  const sv = await jalankanServer(sandbox);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login admin/registrasi/PK sandbox', admin.ok && reg.ok && pk.ok);

    const buatKlien = async (nama, ekstra = {}) => {
      const r = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
        nama, kategori: 'Dewasa', jenis_kelamin: 'L', jenis_program: 'PB',
        tgl_mulai: '2026-01-05', ...ekstra,
      });
      if (!r.ok) throw new Error('buat klien gagal: ' + r.teks);
      return r.json.id;
    };

    // Fase awal: klien baru PB belum terdaftar (belum aktif).
    const idAwal = await buatKlien('Klien Uji Fase Awal');
    const detAwal = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idAwal)).json;
    cek('klien baru PB: belum terdaftar (litmas_saja/belum_aktif) + penjamin kosong',
      ['litmas_saja', 'belum_aktif'].includes(detAwal.keaktifan)
      && Array.isArray(detAwal.penjamin) && detAwal.penjamin.length === 0,
      JSON.stringify({ keaktifan: detAwal.keaktifan, status: detAwal.status }));
    cek('fase awal: POST checklist diterima',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idAwal}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', catatan: '' })).ok);
    // Penolakan fase awal pada klien terpisah.
    const idTolak = await buatKlien('Klien Uji Ditolak Awal');
    const tolakAwal = await api(sv.base, reg.cookie, 'POST', `/api/klien/${idTolak}/penolakan`,
      { alasan: 'Berkas tidak lengkap (uji v1.38)' });
    cek('fase awal: POST penolakan Registrasi diterima', tolakAwal.ok, `=${tolakAwal.status}`);
    const detTolak = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idTolak)).json;
    cek('sesudah ditolak: status Ditolak', detTolak.status === 'Ditolak', detTolak.status);
    cek('sesudah ditolak: checklist tidak bisa diubah lagi (409)',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idTolak}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', catatan: '' })).status === 409);

    // Sedang pembimbingan: noreg lama berkode PB + kedudukan PB Aktif.
    const idAktif = await buatKlien('Klien Uji Pembimbingan', { no_register_lama: 'PB.D/99/XII/2026-900' });
    const detAktif = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idAktif)).json;
    cek('klien PB terdaftar: keaktifan aktif + kedudukan is_aktif_baru',
      detAktif.keaktifan === 'aktif' && detAktif.kedudukan.some(x => x.is_aktif_baru === 1),
      JSON.stringify({ keaktifan: detAktif.keaktifan, status: detAktif.status }));
    cek('pembimbingan: POST checklist ditolak 409',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idAktif}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', catatan: '' })).status === 409);
    cek('pembimbingan: POST penolakan Registrasi ditolak 409',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idAktif}/penolakan`,
        { alasan: 'uji gerbang fase' })).status === 409);
    cek('pembimbingan: POST penolakan Admin TU juga 409 (fase, bukan peran)',
      (await api(sv.base, admin.cookie, 'POST', `/api/klien/${idAktif}/penolakan`,
        { alasan: 'uji gerbang fase' })).status === 409);
    const detAktif2 = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idAktif)).json;
    cek('pembimbingan: status klien tidak berubah oleh penolakan yang ditolak',
      detAktif2.status !== 'Ditolak' && detAktif2.keaktifan === 'aktif', detAktif2.status);

    // Berakhir: kedudukan ditutup, tgl_akhir lewat (pola contoh 2023-03-25).
    const idBerakhir = await buatKlien('Klien Uji Berakhir', { no_register_lama: 'PB.D/98/XII/2026-901' });
    const detB = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idBerakhir)).json;
    const kedB = detB.kedudukan[0];
    await api(sv.base, admin.cookie, 'PUT', `/api/klien/${idBerakhir}/kedudukan/${kedB.id}`,
      { status: 'Selesai', tgl_akhir: '2023-03-25' });
    const detBerakhir = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idBerakhir)).json;
    cek('klien berakhir: keaktifan berakhir', detBerakhir.keaktifan === 'berakhir', detBerakhir.keaktifan);
    cek('berakhir: POST checklist 409 + penolakan 409',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idBerakhir}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', catatan: '' })).status === 409
      && (await api(sv.base, reg.cookie, 'POST', `/api/klien/${idBerakhir}/penolakan`,
        { alasan: 'uji gerbang fase' })).status === 409);

    // ---- Butir 1: tahap akhir selesai = Berakhir turunan ----
    // Contoh screenshot Fayhsa: PB Aktif tgl_akhir kosong +
    // 'Tahap Akhir (selesai) — 2023-03-25' -> Berakhir di semua jalur.
    const idTahap = await buatKlien('Klien Uji Tahap Akhir', {
      no_register_lama: 'PB.D/97/XII/2026-902', tgl_mulai: '2020-01-05',
      tahap_bimbingan: 'Tahap Akhir (selesai) — 2023-03-25',
    });
    const detTahap = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idTahap)).json;
    const kedTahap = detTahap.kedudukan.find(x => x.program === 'PB');
    cek('butir 1 contoh screenshot: keaktifan berakhir',
      detTahap.keaktifan === 'berakhir', detTahap.keaktifan);
    cek('butir 1 contoh screenshot: kedudukan Berakhir turunan 2023-03-25, bukan aktif baru',
      kedTahap.status_turunan === 'Berakhir' && kedTahap.tgl_akhir_turunan === '2023-03-25'
      && kedTahap.is_aktif_baru === 0 && kedTahap.status === 'Aktif',
      JSON.stringify(kedTahap && { s: kedTahap.status, st: kedTahap.status_turunan, tat: kedTahap.tgl_akhir_turunan, iab: kedTahap.is_aktif_baru }));
    const daftarBerakhir = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien?keaktifan=berakhir&q=' + encodeURIComponent('Klien Uji Tahap Akhir'))).json;
    const daftarAktif = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien?keaktifan=aktif&q=' + encodeURIComponent('Klien Uji Tahap Akhir'))).json;
    cek('butir 1: daftar klien berakhir memuat contoh, daftar aktif tidak',
      JSON.stringify(daftarBerakhir).includes('Klien Uji Tahap Akhir')
      && !JSON.stringify(daftarAktif).includes('Klien Uji Tahap Akhir'));

    // Ambigu: ada kedudukan PASCA lebih baru -> tidak ditutup paksa.
    const idAmbigu = await buatKlien('Klien Uji Tahap Ambigu', {
      no_register_lama: 'PB.D/96/XII/2026-903', tgl_mulai: '2020-02-03',
      tahap_bimbingan: 'Tahap Akhir (selesai) — 2021-12-22',
    });
    await api(sv.base, admin.cookie, 'POST', `/api/klien/${idAmbigu}/kedudukan`,
      { program: 'ASIMILASI', jenis: 'Pembimbingan', status: 'Selesai', tgl_mulai: '2022-07-29', tgl_akhir: '2023-01-16' });
    const detAmbigu = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idAmbigu)).json;
    cek('butir 1 ambigu (PASCA lebih baru): tetap aktif, tidak tertutup paksa',
      detAmbigu.keaktifan === 'aktif'
      && detAmbigu.kedudukan.find(x => x.program === 'PB').status_turunan === 'Aktif',
      detAmbigu.keaktifan);

    // Riwayat PASCA lama selesai sebelum tanggal tahap: tetap Berakhir.
    const idRiwayat = await buatKlien('Klien Uji Tahap Riwayat', {
      no_register_lama: 'PB.D/95/XII/2026-904', tgl_mulai: '2021-01-05',
      tahap_bimbingan: 'Tahap Akhir (selesai) — 2023-03-25',
    });
    await api(sv.base, admin.cookie, 'POST', `/api/klien/${idRiwayat}/kedudukan`,
      { program: 'ASIMILASI', jenis: 'Pembimbingan', status: 'Selesai', tgl_mulai: '2019-01-05', tgl_akhir: '2020-01-05' });
    const detRiwayat = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idRiwayat)).json;
    cek('butir 1 riwayat PASCA lama: tetap Berakhir turunan',
      detRiwayat.keaktifan === 'berakhir', detRiwayat.keaktifan);

    // Pola 3/4-selesai dan tanggal masa depan tidak menutup.
    const id34 = await buatKlien('Klien Uji Tahap TigaPerEmpat', {
      no_register_lama: 'PB.D/94/XII/2026-905', tgl_mulai: '2020-01-05',
      tahap_bimbingan: 'Tahap Akhir (3/4-selesai) — 2023-03-25',
    });
    const idDepan = await buatKlien('Klien Uji Tahap MasaDepan', {
      no_register_lama: 'PB.D/93/XII/2026-906', tgl_mulai: '2020-01-05',
      tahap_bimbingan: 'Tahap Akhir (selesai) — 2099-01-01',
    });
    cek('butir 1: 3/4-selesai + tanggal masa depan tetap aktif',
      (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + id34)).json.keaktifan === 'aktif'
      && (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idDepan)).json.keaktifan === 'aktif');

    // 17 kedudukan: status tersimpan Aktif, tgl_akhir sudah lewat.
    const idLewat = await buatKlien('Klien Uji Kedudukan Lewat', {
      no_register_lama: 'PB.D/92/XII/2026-907', tgl_mulai: '2024-01-05',
    });
    const detLewat0 = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idLewat)).json;
    const kemarin = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    await api(sv.base, admin.cookie, 'PUT',
      `/api/klien/${idLewat}/kedudukan/${detLewat0.kedudukan[0].id}`, { tgl_akhir: kemarin });
    const detLewat = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + idLewat)).json;
    cek('butir 1 kedudukan Aktif tgl_akhir lewat: Berakhir turunan + keaktifan berakhir',
      detLewat.keaktifan === 'berakhir'
      && detLewat.kedudukan[0].status === 'Aktif'
      && detLewat.kedudukan[0].status_turunan === 'Berakhir'
      && detLewat.kedudukan[0].is_aktif_baru === 0,
      JSON.stringify({ k: detLewat.keaktifan, st: detLewat.kedudukan[0].status_turunan }));

    // Restart: ambigu masuk Data Perlu Perbaikan KEDUDUKAN tepat 1,
    // terapkan menutup kedudukannya, restart lagi tidak menduplikat.
    await sv.berhenti();
    const sv2 = await jalankanServer(sandbox);
    try {
      const admin2 = await login(sv2.base, 'admin', 'admin123');
      const perb = (await api(sv2.base, admin2.cookie, 'GET', '/api/perbaikan?jenis=KEDUDUKAN')).json;
      cek('butir 1 ambigu masuk Data Perlu Perbaikan KEDUDUKAN tepat 1',
        perb.total === 1 && perb.rows[0].nama === 'Klien Uji Tahap Ambigu'
        && perb.rows[0].status === 'MENUNGGU',
        JSON.stringify(perb.rows && perb.rows.map(r => [r.nama, r.status])));
      const ring = (await api(sv2.base, admin2.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
      cek('ringkasan perbaikan: KEDUDUKAN menunggu 1',
        ring.per_jenis && ring.per_jenis.KEDUDUKAN && ring.per_jenis.KEDUDUKAN.menunggu === 1,
        JSON.stringify(ring.per_jenis));
      const terapkan = await api(sv2.base, admin2.cookie, 'POST',
        `/api/perbaikan/${perb.rows[0].id}/selesaikan`, {});
      cek('terapkan perbaikan KEDUDUKAN: kedudukan ditutup tanggal tahap',
        terapkan.ok && terapkan.json.hasil.status_kedudukan === 'Selesai'
        && terapkan.json.hasil.tgl_akhir === '2021-12-22', terapkan.teks);
      const detAmbigu2 = (await api(sv2.base, admin2.cookie, 'GET', '/api/klien/' + idAmbigu)).json;
      cek('sesudah terapkan: klien ambigu menjadi berakhir',
        detAmbigu2.keaktifan === 'berakhir', detAmbigu2.keaktifan);
    } finally {
      await sv2.berhenti();
    }
    const sv3 = await jalankanServer(sandbox);
    try {
      const admin3 = await login(sv3.base, 'admin', 'admin123');
      const perb3 = (await api(sv3.base, admin3.cookie, 'GET', '/api/perbaikan?jenis=KEDUDUKAN')).json;
      const halaman = await api(sv3.base, '', 'GET', '/');
      cek('GET / memuat data-app-version di login', halaman.ok && halaman.teks.includes('data-app-version'));
      cek('restart sesudah terapkan: baris KEDUDUKAN tidak diduplikat/dihidupkan',
        perb3.total === 1 && perb3.rows[0].status === 'DIPERBAIKI',
        JSON.stringify(perb3.rows && perb3.rows.map(r => r.status)));
    } finally {
      await sv3.berhenti();
    }

  } finally {
    await sv.berhenti();
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// ---------- DB legacy terintegrasi: angka butir 1 + dashboard ----------
console.log('== DB legacy terintegrasi: angka butir 1 + delta dashboard ==');
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — angka butir 1 dilewati');
} else {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(dbSumber, { readOnly: true });
  const hariIni = db.prepare("SELECT date('now','localtime') d").get().d;
  const satu = (sql) => db.prepare(sql).get().n;
  const PASCA = `'PB','CB','CMB','ASIMILASI','ASIMILASI_PIHAK3','ASIMILASI_NON_PIHAK3','CUTI_KELUARGA','CMK','PEMBINAAN_LPKA','PEMBINAAN_AWAL','MUTASI','PELAYANAN_RUTAN','SAKSI_KORBAN','ANTAR_BAPAS','ASESMEN','GRASI','PERUBAHAN_PIDANA','PENGAWASAN','KERJA_SOSIAL','AFTER_CARE'`;
  const tahapLewat = `k.tahap_bimbingan LIKE 'Tahap Akhir (selesai)%' AND substr(k.tahap_bimbingan,-10) < '${hariIni}'`;
  const kedAktifKosong = `EXISTS(SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN(CAST(k.id AS TEXT),CAST(k.id AS TEXT)||'.0') AND kh.status='Aktif' AND (kh.tgl_akhir IS NULL OR TRIM(kh.tgl_akhir)='') AND kh.program IN(${PASCA}))`;
  const n200 = satu(`SELECT COUNT(*) n FROM klien k WHERE ${tahapLewat} AND ${kedAktifKosong}`);
  const nMulti = satu(`SELECT COUNT(*) n FROM (SELECT k.id FROM klien k JOIN kedudukan_hukum kh ON kh.klien_id IN(CAST(k.id AS TEXT),CAST(k.id AS TEXT)||'.0') WHERE ${tahapLewat} AND ${kedAktifKosong} AND kh.program IN(${PASCA}) GROUP BY k.id HAVING COUNT(*)>1)`);
  const nTanpaPenjamin = satu(`SELECT COUNT(*) n FROM klien k WHERE ${tahapLewat} AND ${kedAktifKosong} AND NOT EXISTS(SELECT 1 FROM penjamin p WHERE p.klien_id IN(CAST(k.id AS TEXT),CAST(k.id AS TEXT)||'.0'))`);
  const n17 = satu(`SELECT COUNT(*) n FROM kedudukan_hukum kh WHERE kh.status='Aktif' AND kh.program IN(${PASCA}) AND kh.tgl_akhir IS NOT NULL AND TRIM(kh.tgl_akhir)<>'' AND kh.tgl_akhir < '${hariIni}'`);
  const nBaru = satu(`SELECT COUNT(*) n FROM klien k WHERE ${tahapLewat} AND ${kedAktifKosong} AND EXISTS(SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN(CAST(k.id AS TEXT),CAST(k.id AS TEXT)||'.0') AND kh.program IN(${PASCA}) AND kh.tgl_mulai IS NOT NULL AND kh.tgl_mulai > substr(k.tahap_bimbingan,-10))`);
  console.log(`  .. acuan ${hariIni}: tahap-akhir-selesai lewat + kedudukan PASCA Aktif tgl_akhir kosong = ${n200} klien; >1 kedudukan PASCA = ${nMulti}; tanpa baris penjamin = ${nTanpaPenjamin}; kedudukan PASCA Aktif tgl_akhir lewat = ${n17}; ada kedudukan PASCA lebih baru dari tgl tahap = ${nBaru}`);
  if (hariIni === '2026-12-13') {
    cek('angka butir 1 per 13 Des 2026: 200 / 18 / 154 tanpa penjamin / 17 / 1 lebih baru',
      n200 === 200 && nMulti === 18 && nTanpaPenjamin === 154 && n17 === 17 && nBaru === 1,
      `${n200}/${nMulti}/${nTanpaPenjamin}/${n17}/${nBaru}`);
  } else {
    console.log('  .. tanggal acuan bukan 13 Des 2026 — angka dicatat, tidak dikunci');
  }
  db.close();

  const sandboxLegacy = buatSandbox(dbSumber);
  try {
    const sv = await jalankanServer(sandboxLegacy);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      cek('legacy: login admin jalan', admin.ok, `=${admin.status}`);
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard legacy: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} (pembimbingan ${dash.klienPembimbinganBerakhir} + bebas murni ${dash.klienBebasMurni}) belumAktif=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('legacy: total 9.691 + rekonsiliasi klasifikasi',
        dash.totalKlien === 9691
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === 9691);
      if (hariIni === '2026-12-13') {
        // Delta butir 1 (keputusan Fayhsa (a)): 199 dari 200 tertutup
        // turunan, 1 ambigu tetap Aktif + masuk perbaikan KEDUDUKAN.
        cek('legacy 13 Des 2026: Aktif 1.856 / Berakhir 4.154 / Belum 1.391 / Litmas saja 2.290 (delta -199/+199)',
          dash.klienAktif === 1856 && dash.klienBerakhir === 4154
          && dash.klienPembimbinganBerakhir === 3143 && dash.klienBebasMurni === 1011
          && dash.klienBelumAktif === 1391 && dash.klienLitmasSaja === 2290
          && dash.perKategori.Dewasa.aktif === 1853 && dash.perKategori.Anak.aktif === 3,
          JSON.stringify({ a: dash.klienAktif, b: dash.klienBerakhir, c: dash.klienBelumAktif, d: dash.klienLitmasSaja }));
      }
      const ringL = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
      console.log(`  .. perbaikan legacy: menunggu=${ringL.menunggu} per_jenis=${JSON.stringify(ringL.per_jenis)}`);
      if (hariIni === '2026-12-13') {
        cek('legacy: perbaikan KEDUDUKAN menunggu tepat 1 (yang ambigu)',
          ringL.per_jenis.KEDUDUKAN.menunggu === 1, JSON.stringify(ringL.per_jenis.KEDUDUKAN));
      }
    } finally {
      await sv.berhenti();
    }
    // Restart di DB legacy yang sama: seed tidak menduplikat.
    const svL2 = await jalankanServer(sandboxLegacy);
    try {
      const adminL2 = await login(svL2.base, 'admin', 'admin123');
      const perbL = (await api(svL2.base, adminL2.cookie, 'GET', '/api/perbaikan?jenis=KEDUDUKAN')).json;
      if (hariIni === '2026-12-13') {
        cek('legacy restart: baris KEDUDUKAN tetap tepat 1',
          perbL.total === 1, `total=${perbL.total}`);
      }
    } finally {
      await svL2.berhenti();
    }
  } finally {
    rmSync(sandboxLegacy, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
