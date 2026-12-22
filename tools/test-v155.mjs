// Uji v1.55 — Dropdown Seragam + Mandatory Seragam + Field CSV
// Litmas/Klien + Kolom DB CSV + Field Otomatis (keputusan Fayhsa
// 14 Des 2026 21:03-21:11 WIB). Jalankan dari root salinan uji:
// node tools/test-v155.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.55 ada di AGENTS.md', agents.includes('## Definisi v1.55'));

console.log('== Dropdown seragam (statis) ==');
cek('token --dd-* satu sumber di :root',
  ['--dd-tinggi', '--dd-radius', '--dd-garis', '--dd-panah', '--dd-fokus-ring',
   '--dd-list-radius', '--dd-item-hover', '--dd-list-tinggi-maks'].every(t => css.includes(t + ':')));
cek('select + datalist + ss-input + picker memakai panah bersama',
  css.includes('select:not([multiple])') && css.includes('input[list]')
  && css.includes('.ss-input') && css.includes('.picker input')
  && css.includes('var(--dd-panah)'));
cek('daftar opsi bersama ss/klien-saran/user-dropdown/dd-list',
  ['.ss-list', '.klien-saran', '.user-dropdown', '.dd-list'].every(t => css.includes(t))
  && css.includes('var(--dd-list-shadow)'));
cek('item bersama hover/terpilih satu gaya',
  css.includes('var(--dd-item-hover)') && !/\.ss-item:hover[^}]*#F6F9FC/.test(css));
cek('kelas bersama dipakai di markup app.js + index.html',
  app.includes('dd-kontrol') && app.includes('dd-list') && app.includes('dd-item')
  && app.includes('dd-panah') && html.includes('dd-panah') && html.includes('dd-list'));
cek('tidak ada panah teks lama di UI', !app.includes('▾') && !app.includes('▴') && !html.includes('▾'));
cek('HP: tinggi sentuh + font anti-zoom + daftar tidak overflow',
  css.includes('--dd-tinggi:44px') && css.includes('--dd-font:16px')
  && css.includes('max-width:calc(100vw - 24px)'));
cek('cetak menyembunyikan daftar dropdown',
  /@media print[\s\S]*\.user-dropdown/.test(css) && /@media print[\s\S]*\.dd-list/.test(css));
cek('wadah dropdown diangkat di atas kartu sesudahnya',
  css.includes('z-index:90') || css.includes('z-index: 90'));

console.log('== Mandatory seragam UI (statis) ==');
cek('satu gaya bintang + legenda + highlight + pesan field',
  css.includes('.req{') && css.includes('.wajib-legenda')
  && css.includes('.invalid') && css.includes('.field-err{'));
cek('validator UI: tandai + legenda + highlight + toast + fokus',
  app.includes('function tandaiWajib()') && app.includes('function validasiWajibUI(')
  && app.includes('wajib-legenda') && app.includes("classList.add('invalid')")
  && app.includes('field-err') && app.includes('aria-required'));
cek('validator anti-salah-blokir wizard (Lanjut vs simpan sendiri)',
  app.includes('adaSimpanSendiri') && app.includes("wizard-foot"));
cek('bintang login + ganti password + profil password',
  html.includes('for="lgUser">NIP <span class="req">')
  && html.includes('for="pwLama">Password lama <span class="req">')
  && app.includes('mProfilPwLama') && app.includes('Password lama <span class="req">'));
cek('bintang field kunci wizard/assign/litmas/izin/penjamin',
  app.includes('Pemohon <span class="req">')
  && app.includes('Tanggal mulai layanan / pembimbingan <span class="req">')
  && app.includes('Hubungan dengan klien <span class="req">')
  && app.includes('Tanggal berangkat <span class="req">')
  && app.includes('Tanggal pulang <span class="req">'));
cek('kewajiban kondisional tanpa bintang mutlak',
  app.includes('(wajib bila Perlu Perbaikan') && !app.includes('Catatan (wajib bila Perlu Perbaikan Litmas) <span class="req">'));

console.log('== Field CSV + kolom DB (statis) ==');
const kolomLitmas = ['no_surat_masuk', 'tgl_registrasi', 'no_surat_permintaan',
  'no_surat_pelimpahan', 'tgl_surat_pelimpahan', 'uu', 'perkara_utama'];
const kolomKlien = ['no_register_lapas_rutan', 'uu', 'perkara_utama', 'denda',
  'subsider_pidana', 'uang_pengganti', 'subsider_uang_pengganti', 'remisi_bulan',
  'remisi_hari', 'status_perkara_tambahan', 'perkara_tambahan_1', 'perkara_tambahan_2'];
cek('migrasi v1.55 idempoten kolom CSV', srv.includes('function migrateV155()')
  && srv.includes('KOLOM_CSV_V155') && srv.includes('ADD COLUMN'));
cek('schema.sql memuat kolom CSV baru',
  [...kolomLitmas, ...kolomKlien, 'no_surat_masuk'].every(k => schema.includes(k)));
cek('form wizard memuat field perkara CSV rujukan Bapas (v1.57: register/denda dipakai lagi)',
  ['wPerkaraUtama', 'wVonis', 'wNoPutusan', 'wPerkaraTambahan1', 'wPerkaraTambahan2',
   'wNoRegLapasRutan', 'wDenda']
   .every(id => app.includes(id))
  && !['wRemisiBulan', 'wNoEksekusi'].some(id => app.includes(id)));
cek('form assign/litmas memuat field surat CSV',
  ['wNoSuratMasuk', 'wLayananNoSuratPermintaan', 'wLayananNoSuratPelimpahan',
   'wLayananAsalPermintaan', 'NoSuratMasuk', 'NoSuratPermintaan', 'PerkaraUtama']
   .every(id => app.includes(id)));
cek('Profil 360 menampilkan umur + perkara CSV + surat Litmas',
  app.includes('umurLabel(k.tgl_lahir)') && app.includes('k.perkara_utama')
  && app.includes('l.no_surat_permintaan'));

console.log('== Field otomatis (statis) ==');
cek('umur otomatis dari tanggal lahir + kategori mengikuti umur',
  app.includes('function umurDariTglLahir(') && app.includes('perbaruiUmurOtomatis')
  && app.includes("u < 18 ? 'Anak' : 'Dewasa'"));
cek('field auto read-only: tindak pidana dari pasal',
  app.includes('class="auto-field" readonly') && css.includes('.auto-field'));
cek('nomor register Litmas otomatis (placeholder kosongkan)',
  app.includes('Kosongkan — terisi otomatis'));
cek('tanggal mulai assign otomatis hari ini di server',
  srv.includes('if (!b.tgl_mulai) b.tgl_mulai = hariIniLocal();'));
cek('tenggat Litmas dari tanggal diterima penyerahan',
  srv.includes('tglISOValid(b && b.tgl_diterima)'));

console.log('== Efek tampilan pantas kantor (statis) ==');
cek('loading logo Monalisa di skeleton (mark + cincin + progress)',
  app.includes('loading-logo') && app.includes('logo-mark.svg')
  && app.includes('loading-ring') && app.includes('loading-progress')
  && css.includes('@keyframes logoDenyut') && css.includes('@keyframes cincinPutar')
  && css.includes('@keyframes progressJalan'));
cek('animasi loading CSS transform saja (denyut/putar/progress)',
  /@keyframes logoDenyut\{[^}]*transform:scale/.test(css)
  && css.includes('animation:cincinPutar .9s linear infinite')
  && css.includes('animation:progressJalan 1.6s ease-in-out infinite'));
cek('count-up dashboard sekali per elemen + format ribuan id-ID',
  app.includes('dataset.sudahHitung') && app.includes("toLocaleString('id-ID')")
  && app.includes('animateCounters(v)'));
cek('hover lift kartu halus hanya perangkat hover (bukan sentuh HP)',
  css.includes('@media(hover:hover) and (pointer:fine)')
  && css.includes('transform:translateY(-2px)')
  && css.includes('.stat:hover'));
cek('prefers-reduced-motion mematikan loading/hover + count-up langsung akhir',
  /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.loading-ring[\s\S]*animation:none!important/.test(css)
  && app.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
cek('cetak menyembunyikan panel loading logo',
  /@media print\{\.loading-logo\{display:none!important\}/.test(css));
cek('particle portrait logo: partikel dibatasi + DPR dibatasi',
  app.includes('const PARTIKEL_MAKS = 220')
  && app.includes('Math.min(window.devicePixelRatio || 1, 1.5)')
  && app.includes('particle-canvas') && css.includes('.particle-canvas'));
cek('particle portrait berhenti total: cancelAnimationFrame + canvas dibuang',
  app.includes('cancelAnimationFrame(raf)') && app.includes('canvas.remove()')
  && app.includes('wadah.isConnected'));
cek('particle portrait hormati reduced-motion + fallback logo biasa',
  app.includes("if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;")
  && app.includes('imgLogo.onerror') && app.includes('berhenti()')
  && css.includes('.particle-canvas{display:none!important}'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v155-'));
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
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32555 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v155', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base, dir,
    log: () => keluaran,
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
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function bacaDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}


console.log('== Sandbox DB segar: mandatory server + CSV tersimpan ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk1 = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, reg, pk1].every(x => x.ok && x.id));

    // Kolom CSV ada di DB segar hasil migrasi.
    const kolom = (t) => bacaDb(dir, db => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name));
    cek('kolom CSV litmas ada di DB', kolomLitmas.every(k => kolom('litmas').includes(k)),
      kolom('litmas').join(','));
    cek('kolom CSV klien ada di DB', kolomKlien.every(k => kolom('klien').includes(k)));
    cek('kolom surat masuk registrasi ada di DB',
      ['no_surat_masuk', 'tgl_surat_masuk'].every(k => kolom('registrasi').includes(k)));

    // Mandatory klien baru ditolak 400 pesan seragam.
    const klienKurang = await api(sv.base, reg.cookie, 'POST', '/api/klien', { nama: '' });
    cek('klien tanpa nama/kategori/program ditolak 400 seragam',
      klienKurang.status === 400 && /Isian wajib belum lengkap/.test(klienKurang.json.error || '')
      && Array.isArray(klienKurang.json.wajib_kurang) && klienKurang.json.wajib_kurang.length === 3,
      JSON.stringify(klienKurang.json));

    // Klien lengkap + field perkara CSV tersimpan & terbaca Profil.
    const klien = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Klien Uji CSV 155', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L',
      tgl_lahir: '1990-05-17', pasal: '362', no_register_lapas_rutan: 'REG-LAPAS-155',
      perkara_utama: 'Pencurian', uu: 'KUHP', vonis: '2 tahun', denda: 'Rp1.000.000',
      subsider_pidana: '3 bulan', remisi_bulan: '2', remisi_hari: '15',
      no_putusan: 'PUT-155', tgl_putusan: hariIni, perkara_tambahan_1: 'Perkara lain 155',
    });
    cek('klien baru dengan field CSV tersimpan', klien.ok && klien.json.id, JSON.stringify(klien.json));
    const profil = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + klien.json.id);
    cek('field CSV rujukan Bapas terbaca; luar-Bapas tidak ditulis data baru (v1.57: register+denda dipakai)',
      profil.ok && profil.json.no_register_lapas_rutan === 'REG-LAPAS-155' && profil.json.denda === 'Rp1.000.000'
      && !profil.json.remisi_bulan
      && profil.json.perkara_utama === 'Pencurian' && profil.json.vonis === '2 tahun'
      && profil.json.perkara_tambahan_1 === 'Perkara lain 155');

    // Penjamin tanpa hubungan ditolak; lengkap diterima.
    const pjKurang = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${klien.json.id}/penjamin`, { nama: 'Penjamin 155' });
    cek('penjamin tanpa hubungan ditolak 400 seragam',
      pjKurang.status === 400 && /Hubungan dengan klien wajib diisi/.test(pjKurang.json.error || ''),
      JSON.stringify(pjKurang.json));
    const pj = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${klien.json.id}/penjamin`, { nama: 'Penjamin 155', hubungan: 'Istri' });
    cek('penjamin lengkap diterima', pj.ok, JSON.stringify(pj.json));

    // Litmas langsung tanpa pemohon ditolak; lengkap + surat CSV tersimpan.
    const litKurang = await api(sv.base, reg.cookie, 'POST', '/api/litmas',
      { klien_id: klien.json.id, jenis_litmas: 'PB', tgl_diterima: hariIni });
    cek('Litmas tanpa pemohon ditolak 400 seragam',
      litKurang.status === 400 && /Pemohon wajib diisi/.test(litKurang.json.error || ''),
      JSON.stringify(litKurang.json));
    const lit = await api(sv.base, reg.cookie, 'POST', '/api/litmas', {
      klien_id: klien.json.id, jenis_litmas: 'PB', pemohon: 'Lapas Uji 155',
      tgl_diterima: hariIni, tgl_permintaan: hariIni,
      no_surat_masuk: 'SM-155', no_surat_permintaan: 'SP-155',
      no_surat_pelimpahan: 'SPL-155', tgl_surat_pelimpahan: hariIni,
      uu: 'KUHP', perkara_utama: 'Pencurian',
    });
    cek('Litmas lengkap tersimpan + nomor otomatis + tenggat otomatis',
      lit.ok && lit.json.id, JSON.stringify(lit.json));
    const litBaca = await api(sv.base, reg.cookie, 'GET', '/api/litmas/' + lit.json.id);
    cek('field surat CSV Litmas terbaca + tenggat terisi',
      litBaca.ok && litBaca.json.no_surat_masuk === 'SM-155'
      && litBaca.json.no_surat_permintaan === 'SP-155'
      && litBaca.json.no_surat_pelimpahan === 'SPL-155'
      && !!litBaca.json.deadline && !!litBaca.json.tgl_registrasi,
      JSON.stringify(litBaca.json).slice(0, 300));

    // Ubah Litmas tidak boleh mengosongkan pemohon tercatat.
    const litKosong = await api(sv.base, reg.cookie, 'PUT',
      `/api/litmas/${lit.json.id}/revisi`, { pemohon: '' });
    cek('ubah Litmas mengosongkan pemohon ditolak 400',
      litKosong.status === 400 && /Pemohon wajib diisi/.test(litKosong.json.error || ''),
      JSON.stringify(litKosong.json));

    // Assign Litmas tanpa pemohon ditolak.
    const assignKurang = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${klien.json.id}/layanan`,
      { jenis_layanan: 'Litmas CB', tgl_mulai: hariIni });
    cek('assign Litmas tanpa pemohon ditolak 400 seragam',
      assignKurang.status === 400 && /Pemohon wajib diisi/.test(assignKurang.json.error || ''),
      JSON.stringify(assignKurang.json));

    // Tugas tanpa PK/jenis ditolak seragam.
    const tugasKurang = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { klien_id: klien.json.id });
    cek('tugas tanpa PK/jenis ditolak 400 seragam',
      tugasKurang.status === 400 && /PK yang ditunjuk wajib dipilih/.test(tugasKurang.json.error || ''),
      JSON.stringify(tugasKurang.json));

    // Izin tanpa tanggal berangkat/pulang ditolak.
    const izinKurang = await api(sv.base, admin.cookie, 'POST', '/api/izin',
      { klien_id: klien.json.id, jenis: 'LUAR_KOTA', tujuan: 'Bandung' });
    cek('izin tanpa tanggal berangkat/pulang ditolak 400 seragam',
      izinKurang.status === 400 && /Tanggal berangkat wajib diisi/.test(izinKurang.json.error || ''),
      JSON.stringify(izinKurang.json));

    // Pelanggaran/program kerja tanpa field inti ditolak.
    const langgar = await api(sv.base, admin.cookie, 'POST', '/api/pelanggaran',
      { klien_id: klien.json.id });
    cek('pelanggaran tanpa tanggal/jenis ditolak 400 seragam',
      langgar.status === 400 && /wajib/.test(langgar.json.error || ''), JSON.stringify(langgar.json));

    // Data lama tidak retroaktif: baris klien lama kolom CSV NULL
    // tetap terbaca; penjamin lama tanpa hubungan tidak ditolak saat
    // field lain diubah.
    const pjId = pj.json.id || pj.json.penjamin_id;
    if (pjId) {
      bacaDb(dir, () => {});
      const db = new Database(path.join(dir, 'data', 'monalisa.db'));
      db.prepare('UPDATE penjamin SET hubungan=NULL WHERE id=?').run(pjId);
      db.close();
      const pjUbahLain = await api(sv.base, reg.cookie, 'PUT',
        `/api/klien/${klien.json.id}/penjamin/${pjId}`, { no_telp: '08120000155' });
      cek('penjamin lama tanpa hubungan: ubah field lain tidak ditolak retroaktif',
        pjUbahLain.ok, JSON.stringify(pjUbahLain.json));
      const pjKosongkan = await api(sv.base, reg.cookie, 'PUT',
        `/api/klien/${klien.json.id}/penjamin/${pjId}`, { nama: '' });
      cek('ubah penjamin mengosongkan nama ditolak 400',
        pjKosongkan.status === 400, JSON.stringify(pjKosongkan.json));
    }
    // Pengawasan form tersendiri (bukan Assign Layanan).
    const pngAssign = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${klien.json.id}/layanan`,
      { jenis_layanan: 'Pidana Pengawasan', jenis_pengawasan: 'Berkala', tgl_mulai: hariIni, tgl_akhir: '2028-12-31' });
    cek('assign Pengawasan ditolak berarahan ke menu Pengawasan',
      pngAssign.status === 400 && /menu Pengawasan/.test(pngAssign.json.error || ''),
      JSON.stringify(pngAssign.json));
    const pngKurang = await api(sv.base, reg.cookie, 'POST', '/api/pengawasan',
      { klien_id: klien.json.id, program: 'PB' });
    cek('pengawasan tanpa jenis/PK/periode ditolak 400 seragam',
      pngKurang.status === 400 && /PK pengawas wajib dipilih/.test(pngKurang.json.error || ''),
      JSON.stringify(pngKurang.json));
    // v1.58 — pengawasan hanya klien Sedang Dibimbing: daftarkan
    // pembimbingan PB berdasar hukum dulu (fixture tersupersede).
    const rSk155 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-PB-155/2027', dasar_hukum_tanggal: hariIni, dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rSk155.json.id}`, { klien_id: klien.json.id });
    const asBimb155 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${klien.json.id}/layanan`,
      { registrasi_id: rSk155.json.id, jenis_layanan: 'Pembimbingan PB', pk_id: pk1.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31' });
    await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${rSk155.json.id}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk1.id, klien_id: klien.json.id, registrasi_id: rSk155.json.id, kedudukan_id: asBimb155.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' },
    });
    const png = await api(sv.base, reg.cookie, 'POST', '/api/pengawasan', {
      klien_id: klien.json.id, program: 'PB', jenis_pengawasan: 'Berkala',
      pk_id: pk1.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31',
      hasil_pengawasan: 'Klien patuh wajib lapor',
    });
    cek('form Pengawasan tersendiri tersimpan', png.ok && png.json.id, JSON.stringify(png.json));
    const pngBaca = await api(sv.base, reg.cookie, 'GET', '/api/pengawasan/' + png.json.id);
    cek('pengawasan terbaca: program + periode + hasil',
      pngBaca.ok && pngBaca.json.program === 'PB' && pngBaca.json.tgl_akhir === '2028-12-31'
      && pngBaca.json.catatan_hasil === 'Klien patuh wajib lapor');
    const lapPng = await api(sv.base, reg.cookie, 'GET', '/api/pengawasan/laporan');
    cek('laporan pengawasan tersendiri: total + per program',
      lapPng.ok && lapPng.json.total >= 1 && lapPng.json.per_program.PB >= 1,
      JSON.stringify(lapPng.json).slice(0, 220));
    const mon = await api(sv.base, reg.cookie, 'GET', '/api/monitoring');
    cek('pengawasan mandiri terpantau Monitoring status turunan',
      mon.ok && (mon.json.layanan.daftar || []).some(d => Number(d.pengawasan_id) === Number(png.json.id)
        && d.jenis_layanan === 'Pengawasan' && d.status_layanan === 'Berjalan'),
      JSON.stringify(mon.json.layanan && mon.json.layanan.ringkasan));
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const pngKepala = await api(sv.base, kepala.cookie, 'POST', '/api/pengawasan', {
      klien_id: klien.json.id, program: 'CB', jenis_pengawasan: 'Berkala',
      pk_id: pk1.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31',
    });
    cek('Kepala baca-saja: buat pengawasan ditolak 403', pngKepala.status === 403,
      JSON.stringify(pngKepala.json));
    // Verifier v1.55 — pesan wajib seragam juga di jalur yang
    // sebelumnya berpesan sendiri / bisa mengosongkan field inti.
    const seragam155 = (r) => r.status === 400
      && /^Isian wajib belum lengkap:/.test(r.json.error || '')
      && Array.isArray(r.json.wajib_kurang) && r.json.wajib_kurang.length > 0;
    cek('assign tanpa jenis layanan ditolak 400 seragam', seragam155(
      await api(sv.base, reg.cookie, 'POST', `/api/klien/${klien.json.id}/layanan`, {})));
    cek('registrasi tanpa jenis masuk ditolak 400 seragam', seragam155(
      await api(sv.base, reg.cookie, 'POST', '/api/registrasi', {})));
    cek('sidang manual tanpa tanggal/jenis ditolak 400 seragam', seragam155(
      await api(sv.base, admin.cookie, 'POST', '/api/sidang', {})));
    cek('wizard atomik penjamin tanpa nama ditolak 400 seragam', seragam155(
      await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
        registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 155', tgl_diterima: hariIni },
        klien: { nama: 'Klien Wiz Verifier 155', kategori: 'Dewasa', jenis_program: 'PB' },
        penjamin: { hubungan: 'Istri' },
      })));
    const pngKosongkan = await api(sv.base, admin.cookie, 'PUT',
      '/api/pengawasan/' + png.json.id, { program: '', tgl_mulai: '', tgl_akhir: '' });
    const pngTetap = await api(sv.base, reg.cookie, 'GET', '/api/pengawasan/' + png.json.id);
    cek('ubah pengawasan tidak bisa mengosongkan program/periode inti',
      seragam155(pngKosongkan) && pngTetap.json.program === 'PB'
      && pngTetap.json.tgl_akhir === '2028-12-31', JSON.stringify(pngKosongkan.json));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil test-v155: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
