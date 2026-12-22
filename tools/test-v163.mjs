// Uji v1.63 — Referensi Konsisten + Berperan (keputusan Fayhsa
// 15 Des 2026 02:45 WIB: tampilan Referensi konsisten aplikasi,
// PK tidak perlu melihat Referensi). Admin TU kelola penuh,
// pejabat/Registrasi baca-saja, Kepala hanya melihat, dropdown
// form PK tetap jalan lewat endpoint baca form terpisah.
// Jalankan dari root salinan uji: node tools/test-v163.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.63 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.63 — Referensi Konsisten + Berperan')
  && agents.indexOf('## Definisi v1.63') < agents.indexOf('## Sebelum push')
  && agents.includes('/api/ref-form/*'));

console.log('== Server: lantai peran + pisah endpoint form ==');
cek('matriks bawaan referensi: pejabat lihat saja, PK nol, Admin penuh',
  srv.includes("'referensi':   { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 1] }"));
cek('aturan inti referensi tidak bisa dibuka matriks',
  srv.includes("referensi: { lihat: ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU'], buat: ['ADMIN_TU'], ubah: ['ADMIN_TU'], hapus: ['ADMIN_TU'] }"));
cek('gerbang lihat/kelola referensi ada, kelola hanya Admin TU',
  srv.includes('function bolehLihatReferensi(user)')
  && srv.includes('function bolehKelolaReferensi(user)')
  && srv.includes("return !!user && user.peran === 'ADMIN_TU';")
  && srv.includes('function requireLihatReferensi(req, res, next)')
  && srv.includes('function requireKelolaReferensi(aksi)'));
cek('daftar/kelola /api/ref/* bergerbang, form /api/ref-form/* semua login',
  srv.includes("app.get(`/api/ref/${key}`, requireAuth, requireLihatReferensi, bacaRefBaru(false));")
  && srv.includes("app.get(`/api/ref-form/${key}`, requireAuth, bacaRefBaru(true));")
  && srv.includes("app.get('/api/ref/:type', requireAuth, requireLihatReferensi, bacaRefLama);")
  && srv.includes("app.get('/api/ref-form/:type', requireAuth, bacaRefLama);")
  && srv.includes("app.get('/api/ref-form/alasan-pencabutan', requireAuth, bacaAlasanPencabutan);")
  && (srv.match(/requireKelolaReferensi\('(buat|ubah|hapus)'\)/g) || []).length === 6);
cek('meta referensi ikut bergerbang menu',
  srv.includes("app.get('/api/ref/tindak-pidana/meta', requireAuth, requireLihatReferensi,")
  && srv.includes("app.get('/api/ref/jenis-litmas/meta', requireAuth, requireLihatReferensi,"));
cek('tidak ada lagi REF_BARU_ROLES kelola Kepala/Kasi/Kasubsi',
  !srv.includes('REF_BARU_ROLES'));

console.log('== UI: menu berperan + tampilan konsisten ==');
cek('nav Referensi tanpa PK, lantai bisaLihatReferensi di filter menu',
  app.includes("['referensi', 'Referensi', 'book', 'Data Master', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']]")
  && app.includes("if (k === 'referensi') {")
  && app.includes('function bisaLihatReferensi()')
  && app.includes('function bisaKelolaReferensi()'));
cek('renderReferensi: guard PK + chip Kelola/Lihat saja, tanpa desc',
  app.includes('if (!bisaLihatReferensi()) {')
  && app.includes("bisaKelolaReferensi() ? 'Kelola' : 'Lihat saja'")
  && !app.includes('Sumber dropdown form. Kelola lewat tab')
  && !app.includes('cfg.desc'));
cek('panel tab aktif saja (lazy), tidak memuat semua tab sekaligus',
  app.includes('cariRefBaru(REF_TAB_AKTIF);')
  && !app.includes('Object.keys(REF_BARU_CFG).forEach(k => cariRefBaru(k))')
  && app.includes('function refPanelHTML(key)')
  && app.includes('id="refPanelWrap"'));
cek('toolbar cari/filter/tambah satu baris, tanpa label penjelasan',
  app.includes('<div class="ref-toolbar" data-tb135="1">')
  && app.includes('aria-label="Cari ${cfg.label}"')
  && !app.includes('<div class="search"><label>Cari</label>'));
cek('dropdown form frontend memakai ref-form, menu memakai ref',
  app.includes("api('/api/ref-form/' + t)")
  && app.includes("api('/api/ref-form/' + key)")
  && app.includes("api('/api/ref-form/jenis_litmas')")
  && app.includes("api('/api/ref-form/tindak-pidana?q='")
  && app.includes("api('/api/ref/' + key)")
  && app.includes("api('/api/ref/' + key + '/' + id, { method: 'PUT'"));
cek('CSS tab pill aktif navy+emas, HP tab geser + tabel scroll terkendali',
  css.includes('.tabs.ref-tabs button.active{background:var(--navy);border-color:var(--navy);color:#fff;box-shadow:inset 0 -3px 0 var(--gold)}')
  && /\.tabs\.ref-tabs\{flex-wrap:nowrap;overflow-x:auto/.test(css)
  && css.includes('.ref-table-wrap{overflow-x:auto;overflow-y:auto;-webkit-overflow-scrolling:touch;max-width:100%}')
  && css.includes('.ref-toolbar{align-items:center;flex-wrap:nowrap}'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v163-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32663 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v163', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI;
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
    base, dir, log: () => keluaran,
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

console.log('== Sandbox: peran Referensi + dropdown form PK ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login peran seed', [admin, kepala, kasi, reg, pk, pk2].every(x => x.ok && x.id));

    // Hak efektif = sumber menu frontend.
    const hakPk = (await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya')).json;
    cek('PK hak efektif referensi semua false (menu tidak tampil)',
      hakPk.modul.referensi.lihat === false && hakPk.modul.referensi.buat === false
      && hakPk.modul.referensi.ubah === false && hakPk.modul.referensi.hapus === false,
      JSON.stringify(hakPk.modul.referensi));
    for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Registrasi', reg]]) {
      const h = (await api(sv.base, u.cookie, 'GET', '/api/hak-akses/saya')).json;
      cek(`${nama} hak referensi lihat saja`,
        h.modul.referensi.lihat === true && h.modul.referensi.buat === false
        && h.modul.referensi.ubah === false && h.modul.referensi.hapus === false,
        JSON.stringify(h.modul.referensi));
    }
    const hakAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/hak-akses/saya')).json;
    cek('Admin TU hak referensi penuh',
      ['lihat', 'buat', 'ubah', 'hapus'].every(a => hakAdmin.modul.referensi[a] === true));

    // PK ditolak daftar/kelola Referensi (403 sopan, tanpa detail internal).
    for (const url of ['/api/ref/kelurahan', '/api/ref/tindak-pidana?limit=5',
      '/api/ref/pendidikan', '/api/ref/jenis_litmas', '/api/ref/tindak-pidana/meta',
      '/api/ref/jenis-litmas/meta', '/api/ref/alasan-pencabutan']) {
      const r = await api(sv.base, pk.cookie, 'GET', url);
      cek(`PK GET ${url} -> 403 sopan`, r.status === 403
        && /Menu Referensi khusus/.test(r.json.error || '')
        && !/stack|sqlite|server\.js|\/api\//i.test(r.json.error || ''),
        `${r.status} ${JSON.stringify(r.json)}`);
    }
    const pkPost = await api(sv.base, pk.cookie, 'POST', '/api/ref/pendidikan', { nama: 'Uji PK V163' });
    cek('PK POST referensi -> 403 kelola Admin TU', pkPost.status === 403
      && /hanya dikelola Admin TU/.test(pkPost.json.error || ''), JSON.stringify(pkPost.json));

    // Dropdown form PK tetap jalan semua jalur loadRefs/autocomplete.
    const formWilayah = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/kelurahan');
    const formKec = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/kecamatan');
    const formJenis = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/jenis_litmas');
    const formPend = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/pendidikan');
    const formPenerbit = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/penerbit-dasar-hukum');
    const formAlasan = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/alasan-pencabutan');
    const formPasal = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/tindak-pidana?q=362&limit=10&untuk_form=1');
    cek('PK dropdown form wilayah/jenis Litmas tetap jalan',
      formWilayah.ok && Array.isArray(formWilayah.json) && formWilayah.json.length > 0
      && formKec.ok && formKec.json.length > 0
      && formJenis.ok && formJenis.json.length > 0);
    cek('PK dropdown form pendidikan/penerbit/alasan tetap jalan',
      formPend.ok && formPend.json.rows.length > 0
      && formPenerbit.ok && formPenerbit.json.rows.length > 0
      && formAlasan.ok && Array.isArray(formAlasan.json) && formAlasan.json.length === 5);
    cek('PK autocomplete pasal form tetap jalan (Historis pasal persis, tanpa Nonaktif)',
      formPasal.ok && formPasal.json.rows.length > 0
      && formPasal.json.rows.every(r => (r.status || 'AKTIF') !== 'NONAKTIF'
        && ((r.status || 'AKTIF') === 'AKTIF' || String(r.pasal) === '362')),
      JSON.stringify(formPasal.json).slice(0, 200));

    // Pejabat/Registrasi baca daftar, ditolak ubah.
    for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Registrasi', reg]]) {
      const baca = await api(sv.base, u.cookie, 'GET', '/api/ref/pendidikan?limit=5');
      const bacaWilayah = await api(sv.base, u.cookie, 'GET', '/api/ref/kelurahan');
      const tulis = await api(sv.base, u.cookie, 'POST', '/api/ref/pendidikan', { nama: 'Uji ' + nama + ' V163' });
      cek(`${nama} baca daftar Referensi jalan, tambah ditolak 403`,
        baca.ok && baca.json.rows.length > 0 && bacaWilayah.ok && tulis.status === 403,
        `${baca.status}/${bacaWilayah.status}/${tulis.status}`);
    }
    const kepalaPut = await api(sv.base, kepala.cookie, 'PUT', '/api/ref/pendidikan/1', { nama: 'Diubah Kepala' });
    const kepalaDel = await api(sv.base, kepala.cookie, 'DELETE', '/api/ref/pendidikan/1');
    cek('Kepala ubah/hapus referensi ditolak (tetap hanya melihat)',
      kepalaPut.status === 403 && kepalaDel.status === 403);

    // Admin TU kelola penuh: tambah -> ubah -> hapus (baru + lama).
    const tambah = await api(sv.base, admin.cookie, 'POST', '/api/ref/pendidikan', { nama: 'Uji Admin V163' });
    cek('Admin TU tambah referensi jalan', tambah.ok && tambah.json.id, JSON.stringify(tambah.json));
    const ubah = await api(sv.base, admin.cookie, 'PUT', `/api/ref/pendidikan/${tambah.json.id}`, { nama: 'Uji Admin V163 Diubah' });
    const cekUbah = await api(sv.base, admin.cookie, 'GET', '/api/ref/pendidikan?q=Uji%20Admin%20V163');
    cek('Admin TU ubah referensi jalan', ubah.ok
      && cekUbah.json.rows.some(r => r.nama === 'Uji Admin V163 Diubah'));
    const hapus = await api(sv.base, admin.cookie, 'DELETE', `/api/ref/pendidikan/${tambah.json.id}`);
    cek('Admin TU hapus referensi jalan', hapus.ok);
    const tambahLama = await api(sv.base, admin.cookie, 'POST', '/api/ref/mitra', { nama: 'Mitra Uji V163' });
    const hapusLama = tambahLama.json.id
      ? await api(sv.base, admin.cookie, 'DELETE', `/api/ref/mitra/${tambahLama.json.id}`) : { ok: false };
    cek('Admin TU kelola referensi lama (mitra) jalan', tambahLama.ok && hapusLama.ok);

    // Operator Registrasi (PK ber-fungsi): lihat saja, bukan kelola.
    const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
    const opReg = (daftarFungsi.fungsi || []).find(f => f.kode === 'OPERATOR_REGISTRASI');
    const beri = await api(sv.base, admin.cookie, 'POST', `/api/users/${pk2.id}/fungsi`, { fungsi_id: opReg.id });
    const hakOp = (await api(sv.base, pk2.cookie, 'GET', '/api/hak-akses/saya')).json;
    const bacaOp = await api(sv.base, pk2.cookie, 'GET', '/api/ref/pendidikan?limit=3');
    const tulisOp = await api(sv.base, pk2.cookie, 'POST', '/api/ref/pendidikan', { nama: 'Uji Operator V163' });
    cek('PK Operator Registrasi lihat Referensi saja, kelola ditolak',
      beri.ok && hakOp.modul.referensi.lihat === true && hakOp.modul.referensi.buat === false
      && bacaOp.ok && tulisOp.status === 403,
      JSON.stringify(hakOp.modul.referensi));

    // Matriks tidak bisa membuka aturan inti.
    const bukaPk = await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses', {
      perubahan: [{ modul: 'referensi', peran: 'PK', boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 0, boleh_hapus: 0 }],
    });
    const bukaKepala = await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses', {
      perubahan: [{ modul: 'referensi', peran: 'KEPALA', boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 1, boleh_hapus: 1 }],
    });
    cek('Admin TU tidak bisa membuka Referensi PK/Kepala lewat matriks',
      bukaPk.status === 400 && bukaKepala.status === 400,
      `${bukaPk.status}/${bukaKepala.status}`);

    await sv.berhenti();

    // Migrasi baris lama melanggar: paksa DB seperti sebelum v1.63,
    // restart harus memperbaikinya idempoten.
    const db = new Database(path.join(dir, 'data', 'monalisa.db'));
    db.prepare("UPDATE hak_akses SET boleh_lihat=1, boleh_buat=1, boleh_ubah=1, boleh_hapus=1 WHERE modul='referensi' AND peran IN ('PK','KEPALA','KASI')").run();
    const tugasPk = db.prepare("SELECT id FROM fungsi_tugas WHERE kode='TUGAS_PK'").get();
    db.prepare(`INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus)
      VALUES (?, 'referensi', 1, 1, 1, 0)
      ON CONFLICT(fungsi_id,modul) DO UPDATE SET boleh_lihat=1, boleh_submit=1, boleh_edit=1`).run(String(tugasPk.id));
    db.close();
    sv = await jalankanServer(dir);
    const pkLagi = await login(sv.base, 'fayhsa', 'fayhsa123');
    const kepalaLagi = await login(sv.base, 'kepala', 'kepala123');
    const hakPkLagi = (await api(sv.base, pkLagi.cookie, 'GET', '/api/hak-akses/saya')).json;
    const tolakLagi = await api(sv.base, pkLagi.cookie, 'GET', '/api/ref/pendidikan');
    const formLagi = await api(sv.base, pkLagi.cookie, 'GET', '/api/ref-form/pendidikan');
    const kepalaTulisLagi = await api(sv.base, kepalaLagi.cookie, 'POST', '/api/ref/pendidikan', { nama: 'Uji Kepala Migrasi' });
    cek('migrasi matriks/fungsi lama: PK tetap tanpa menu, form tetap jalan',
      hakPkLagi.modul.referensi.lihat === false && tolakLagi.status === 403 && formLagi.ok);
    cek('migrasi matriks lama: Kepala kembali lihat saja', kepalaTulisLagi.status === 403);
    const db2 = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const barisPk = db2.prepare("SELECT * FROM hak_akses WHERE modul='referensi' AND peran='PK'").get();
    const barisKepala = db2.prepare("SELECT * FROM hak_akses WHERE modul='referensi' AND peran='KEPALA'").get();
    const fungsiPk = db2.prepare("SELECT fh.* FROM fungsi_hak fh JOIN fungsi_tugas f ON f.id=fh.fungsi_id WHERE f.kode='TUGAS_PK' AND fh.modul='referensi'").get();
    db2.close();
    cek('baris DB lama diperbaiki: PK 0/0/0/0, Kepala 1/0/0/0, fungsi PK dicabut',
      barisPk.boleh_lihat === 0 && barisPk.boleh_buat === 0
      && barisKepala.boleh_lihat === 1 && barisKepala.boleh_buat === 0 && barisKepala.boleh_hapus === 0
      && (!fungsiPk || (fungsiPk.boleh_lihat === 0 && fungsiPk.boleh_submit === 0 && fungsiPk.boleh_edit === 0)),
      JSON.stringify({ barisPk, barisKepala, fungsiPk }));
    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil test-v163: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
