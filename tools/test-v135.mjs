// Uji v1.35 — Paket Perapihan UI: toolbar pencarian+filter ringkas
// (filter utama + Filter lanjutan + chip aktif + reset), dropdown
// panjang bisa diketik (searchable-select), saran klien langsung di
// form, teks keterangan dipangkas. Murni tampilan: parameter API dan
// angka hasil filter tidak berubah.
// Jalankan dari root salinan uji:  node tools/test-v135.mjs
// Server uji di sandbox sementara dengan salinan DB terintegrasi
// (../monalisa-hp-test-v2/monalisa-terintegrasi.db) — DB utama tidak
// disentuh, token pengingat dihapus di sandbox. Keluar 0 bila lulus.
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
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const catatan = readFileSync('tools/CATATAN-v135-teks.md', 'utf8');

console.log('== Sintaks ==');
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check server.js (tidak disentuh v1.35)', nodeCheck('server.js'));

console.log('== Statis: toolbar/filter semua menu ==');
const jumlahToolbar = (app.match(/class="toolbar/g) || []).length;
cek(`menu bertabel memakai .toolbar (${jumlahToolbar} titik: Klien, Litmas, Sidang, Bimker x2, Pembimbingan, Pelanggaran x2, Laporan x3, Agenda, Registrasi, Tugas Saya, Tugas PK, Monitoring, Perbaikan, Izin, Pengawasan, Arsip, User, Admin Fonnte)`,
  jumlahToolbar >= 21, `jumlah=${jumlahToolbar}`);
cek('Referensi memakai .ref-toolbar yang ikut dirapikan', app.includes('class="ref-toolbar"') && app.includes("querySelectorAll('.toolbar, .ref-toolbar')"));
cek('rapikanToolbar: pencarian + 2 filter utama + Filter lanjutan berpenanda + chip + reset',
  app.includes('function rapikanToolbar') && app.includes('Filter lanjutan') && app.includes('tb-badge')
  && app.includes('tb-chiprow') && app.includes('Reset filter') && app.includes('tb-lanjutan'));
cek('chip/reset mengembalikan nilai default & memicu handler asli (parameter sama)',
  app.includes('function tbBersihkan') && app.includes('function tbDefault') && app.includes("dispatchEvent(new Event(el.type === 'text'"));
cek('CSS HP: grid filter 2 kolom, pencarian menonjol, select min-width dinetralkan',
  css.includes('@media(max-width:640px)') && css.includes('.tb-grid{grid-template-columns:1fr 1fr')
  && css.includes('.tb-grid select,.tb-grid input{width:100%;min-width:0}'));
cek('rentang tanggal Agenda/Pembimbingan berdua filter utama',
  app.includes('#agDari, #agSampai, #bimbDari, #bimbSampai') && app.includes('rentang.length === 2'));
cek('cetak: toolbar/filter/saran tidak ikut tercetak',
  css.includes('.toolbar,.ref-toolbar,.tb-chiprow,.ss-list,.klien-saran,.tb-jenis{display:none!important}'));

console.log('== Statis: searchable-select ==');
cek('komponen ada: ambang >=8 opsi, keyboard panah/Enter/Esc, nilai dari select asli',
  app.includes('function jadikanSearchableSelect') && app.includes('sel.options.length < 8')
  && app.includes("'ArrowDown'") && app.includes("'Enter'") && app.includes("'Escape'")
  && app.includes('sel.value = opsi.value'));
cek('dropdown pendek tidak dipaksa (ambang 8) + hanya picker klien dikecualikan (tpkSel/ajkSel/pbLSel ikut searchable)',
  app.includes("sel.classList.contains('picker-sel')") && !app.includes('/Sel$/'));
cek('tanpa dependensi/CDN baru di blok v1.35',
  !app.slice(app.indexOf('v1.35 — Paket Perapihan UI')).match(/https?:\/\/|cdn\./i));
// Unit: fungsi saring murni diekstrak & dijalankan apa adanya.
{
  const blok = app.slice(app.indexOf('function ssNormal'), app.indexOf('function ssLabelTerpilih'));
  const ssSaringOpsi = new Function(blok + '; return ssSaringOpsi;')();
  const opsi = [{ value: '', label: 'Semua PK' }, { value: '25', label: 'Ahmad Saipulloh' }, { value: '7', label: 'Budi Santoso' }, { value: '9', label: 'Siti Rahmawati' }];
  cek('saring "ahmad" -> Ahmad Saipulloh saja, nilai 25 utuh',
    JSON.stringify(ssSaringOpsi(opsi, 'ahmad')) === JSON.stringify([{ value: '25', label: 'Ahmad Saipulloh' }]));
  cek('saring kosong -> semua opsi; saring tanpa cocok -> kosong',
    ssSaringOpsi(opsi, '').length === 4 && ssSaringOpsi(opsi, 'zzzqqq').length === 0);
  cek('saring tidak peka huruf besar/kecil',
    ssSaringOpsi(opsi, 'SITI').length === 1 && ssSaringOpsi(opsi, 'SITI')[0].value === '9');
}

console.log('== Statis: pencarian klien di form ==');
cek('klienPickerHTML: saran langsung saat mengetik + 1 klik pilih + keyboard',
  app.includes('function klienPickerInput') && app.includes('function pilihKlienSaran')
  && app.includes('function klienPickerKey') && app.includes('klien-saran'));
cek('picker memakai /api/klien + pelengkap /api/klien/saran-nama (cakupan server)',
  app.slice(app.indexOf('async function searchKlienPicker'), app.indexOf('function tingkatBadge'))
    .includes("/api/klien?q=") && app.slice(app.indexOf('async function searchKlienPicker'), app.indexOf('function tingkatBadge')).includes('/api/klien/saran-nama?q='));
cek('pickedKlien tetap membaca select tersembunyi (kontrak lama utuh)',
  app.includes("function pickedKlien(prefix) { const s = $('#' + prefix + 'Sel'); return s ? s.value : ''; }"));
cek('wizard registrasi: peringatan klien mirip saat mengetik nama (2 wizard)',
  (app.match(/saranNamaWizard\(/g) || []).length >= 3 && app.includes('Klien mirip sudah ada'));
cek('MAJOR-1: picker menyaring saran lewat_litmas (luar caseload) untuk semua peran',
  app.includes('!x.lewat_litmas && !rows.some'));
cek('MINOR-1: race picker — timer dibatalkan saat pilih, penjaga urutan, Enter hanya saat kotak terbuka',
  app.includes('clearTimeout(_pickerTimers[prefix]); // batalkan pencarian tertunda')
  && app.includes('_pickerSeq[prefix] !== seq')
  && app.includes("const terbuka = box && !box.classList.contains('hidden')"));

console.log('== Statis: teks terpangkas & kutipan login ==');
cek('teks kunci lama yang panjang sudah hilang',
  !app.includes('Daftar semua Litmas dengan pagination server')
  && !app.includes('Pencarian &amp; filter dihitung server')
  && !app.includes('Data salah input yang diarsipkan Admin TU. Data terarsip tidak tampil'));
cek('pesan error berdetail internal diganti umum (butir 7)',
  !app.includes('Endpoint /api/registrasi') && !app.includes('backend v1.4'));
cek('CATATAN-v135-teks.md mencatat perubahan teks', catatan.includes('Filter lanjutan') && (catatan.match(/^\| /gm) || []).length >= 30);
cek('kutipan login utuh', index.includes('Transformasi digital layanan pemasyarakatan untuk mewujudkan pelayanan publik yang PASTI'));
cek('isi prosedural utuh ringkas: pelimpahan 30 hari, izin kota/negeri+PAS-05, user password/NIP, tugas siap di-review',
  app.includes('pengakhiran di Bapas asal setelah konfirmasi penerimaan (maks 30 hari)')
  && app.includes('Luar negeri: sama, di Bapas saja') && app.includes('PAS-05/2026')
  && app.includes('password baru wajib diganti saat login pertama') && app.includes('user baru wajib NIP')
  && app.includes('Selesai = Litmas siap di-review'));
cek('judul kartu Beranda tanpa versi internal', app.includes('Alur Otomatis &amp; Monitoring</h3>') && !app.includes('Alur Otomatis &amp; Monitoring (v1.11)'));
cek('teks baru tanpa hardcode kota/detail internal',
  !app.slice(app.indexOf('v1.35 — Paket Perapihan UI')).match(/Jakarta Barat|SQLite|server\.js|app\.js/));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v135-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32135 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v135', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base,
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
async function api(base, cookie, url) {
  const r = await fetch(base + url, { headers: { Cookie: cookie } });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const total = (d) => (d && (d.total != null ? d.total : (d.rows ? d.rows.length : (Array.isArray(d) ? d.length : null))));

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    const { DatabaseSync } = require('node:sqlite');
    const bcrypt = require('bcryptjs');
    const db = new DatabaseSync(path.join(sandbox, 'data', 'monalisa.db'));
    const ahmad = db.prepare("SELECT id, username FROM users WHERE nama LIKE '%Ahmad Saipulloh%' AND peran='PK' AND aktif=1").get();
    cek('akun PK contoh ditemukan di DB', !!ahmad);
    db.prepare('UPDATE users SET password_hash=?, must_change_password=0 WHERE id=?')
      .run(bcrypt.hashSync('uji-v135-sandi', 10), ahmad.id);
    const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
    if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci='fonnte_token'").run();
    const contoh = db.prepare("SELECT id, nama, no_registrasi, no_register_lama FROM klien WHERE nama IS NOT NULL AND length(nama) > 8 ORDER BY id LIMIT 1").get();
    const luarCaseload = db.prepare('SELECT k.id, k.nama, k.pk_id FROM klien k JOIN litmas l ON l.klien_id=k.id WHERE CAST(l.pk_id AS INTEGER)=? AND (k.pk_id IS NULL OR CAST(k.pk_id AS INTEGER)<>?) AND length(k.nama)>8 LIMIT 1').get(ahmad.id, ahmad.id);
    db.close();

    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const pk = await login(sv.base, ahmad.username, 'uji-v135-sandi');
      cek('login Admin + PK', admin.ok && pk.ok, `admin=${admin.status} pk=${pk.status}`);

      console.log('== API: kombinasi filter = angka baseline (parameter sama) ==');
      const dash = (await api(sv.base, admin.cookie, '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmas saja=${dash.klienLitmasSaja}`);
      cek('dashboard menjumlah total DB terintegrasi', dash.totalKlien > 9000
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien);
      const klienSemua = total((await api(sv.base, admin.cookie, '/api/klien?limit=1')).json);
      const klienAktif = total((await api(sv.base, admin.cookie, '/api/klien?limit=1&keaktifan=aktif')).json);
      const klienAnakAktif = total((await api(sv.base, admin.cookie, '/api/klien?limit=1&keaktifan=aktif&kategori=Anak')).json);
      console.log(`  klien: semua=${klienSemua} aktif=${klienAktif} anak+aktif=${klienAnakAktif}`);
      cek('filter klien: aktif = dashboard aktif, anak+aktif <= aktif',
        klienAktif === dash.klienAktif && klienAnakAktif <= klienAktif && klienSemua === dash.totalKlien);
      const lit2027 = total((await api(sv.base, admin.cookie, '/api/litmas?limit=1&tahun=2027')).json);
      const litSemua = total((await api(sv.base, admin.cookie, '/api/litmas?limit=1')).json);
      const litMasuk = total((await api(sv.base, admin.cookie, '/api/litmas?limit=1&tahun=semua&status=Masuk')).json);
      console.log(`  litmas: 2027=${lit2027} semua=${litSemua} masuk=${litMasuk}`);
      cek('filter litmas: 2027 <= semua, Masuk <= semua', lit2027 <= litSemua && litMasuk <= litSemua && litSemua > 9000);
      const pkList = (await api(sv.base, admin.cookie, '/api/pk-list')).json || [];
      cek(`daftar PK panjang untuk searchable-select (${Array.isArray(pkList) ? pkList.length : '?'} PK >= 8)`,
        Array.isArray(pkList) && pkList.length >= 8);
      if (Array.isArray(pkList) && pkList.length) {
        const litPk = total((await api(sv.base, admin.cookie, `/api/litmas?limit=1&tahun=semua&pk_id=${pkList[0].id}`)).json);
        console.log(`  litmas PK pertama (${pkList[0].nama}): ${litPk}`);
        cek('filter PK terpilih dari dropdown menghasilkan angka wajar', litPk >= 0 && litPk <= litSemua);
      }

      console.log('== API: pencarian klien form ==');
      const kata = contoh.nama.split(' ')[0];
      const cari = (await api(sv.base, admin.cookie, '/api/klien?q=' + encodeURIComponent(kata) + '&limit=10')).json;
      const rows = (cari && cari.rows) || [];
      cek(`pencarian form menemukan klien contoh (kata "${kata}", ${rows.length} hasil)`, rows.length > 0);
      const saran = (await api(sv.base, admin.cookie, '/api/klien/saran-nama?q=' + encodeURIComponent(contoh.nama.slice(0, 6)))).json;
      cek('saran-nama mengembalikan saran mirip', !!(saran && Array.isArray(saran.saran) && saran.saran.length));
      const cariPk = (await api(sv.base, pk.cookie, '/api/klien?q=' + encodeURIComponent(kata) + '&limit=10')).json;
      cek('pencarian form PK tetap dalam caseload (hasil <= admin)',
        total(cariPk) != null && total(cariPk) <= Math.max(total(cari) || 0, 10) || ((cariPk.rows || []).length <= rows.length));
      // MAJOR-1 probe: klien luar caseload PK yang hanya ditunjuk lewat
      // Litmas boleh muncul di saran-nama berpenanda lewat_litmas
      // (Daftar Klien), tapi TIDAK boleh lolos saring picker form.
      cek('kandidat klien luar caseload PK ditemukan untuk probe', !!luarCaseload,
        luarCaseload ? '' : 'tidak ada kandidat');
      if (luarCaseload) {
        const sdPk = (await api(sv.base, pk.cookie, '/api/klien/saran-nama?q=' + encodeURIComponent(luarCaseload.nama))).json;
        const saranPk = (sdPk && sdPk.saran) || [];
        const berpenanda = saranPk.filter(x => x.lewat_litmas);
        const lolosPicker = saranPk.filter(x => !x.lewat_litmas);
        console.log(`  probe PK: saran=${saranPk.length} lewat_litmas=${berpenanda.length} lolos picker=${lolosPicker.length}`);
        cek('saran picker PK tidak memuat klien luar caseload (lewat_litmas tersaring)',
          !lolosPicker.some(x => String(x.id) === String(luarCaseload.id)) && berpenanda.every(x => !lolosPicker.includes(x)));
        const eksakPk = (await api(sv.base, pk.cookie, '/api/klien?q=' + encodeURIComponent(luarCaseload.nama) + '&limit=10')).json;
        cek('pencarian eksak picker PK konsisten caseload (kandidat tidak muncul)',
          !((eksakPk && eksakPk.rows) || []).some(x => String(x.id) === String(luarCaseload.id)));
      }
      const arsip = await api(sv.base, admin.cookie, '/api/arsip');
      cek('menu Arsip Data tetap bisa dimuat Admin TU', arsip.ok);
    } finally { await sv.berhenti(); }
  } finally { rmSync(sandbox, { recursive: true, force: true }); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
