// Uji v2.22 — nomor urut klien per tipe, mulai 1 tiap awal tahun:
// permintaan Fayhsa 19 Des 2026 "Tiap awal tahun nomor urut klien
// dimulai dari satu ya, terus nanti nomornya harus urut berdasarkan
// tipe klien". Format tetap NNNN/KODE/BULAN_ROMAWI/TAHUN (DW Dewasa,
// AN Anak, AB Anak <12 terbukti); urutan DW/AN/AB sendiri-sendiri per
// tahun registrasi (Dewasa pertama 2027 = 0001/DW/I/2027, Anak
// pertama 2027 = 0001/AN/I/2027, Dewasa kedua = 0002/DW/...). Bulan/
// tahun dari tanggal registrasi bisnis existing (tgl_daftar wizard/
// buat klien; jalur perbaikan tanggal bisnisnya), bukan tanggal
// impor. Nomor terbit/historis tidak diubah; generator melanjutkan
// sesudah nomor terbesar TIPE SAMA tahun sama (manual/impor/terarsip)
// supaya tidak duplikat. Satu penerbit terbitkanNomorRegisterResmi:
// wizard/buat klien/ganti klien lewat buatKlienInternal, Terapkan
// perbaikan langsung; impor CSV nomor file dihormati, tanpa nomor
// tetap REG- (tidak membakar urutan). Penghitung lama gabungan
// (tahun saja) dibangun ulang per (tahun,kode) migrateV222.
// Tanpa Playwright; fixture anonim, DB sandbox segar + sandbox
// upgrade bentuk lama. Jalankan dari root salinan uji:
// node tools/test-v222.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.61';"));
cek('definisi v2.22 di arsip sesudah v2.21, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.22') > arsip.indexOf('## Definisi v2.21')
  && arsip.indexOf('## Definisi v2.22') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: urutan per tipe mulai 1 tiap awal tahun',
  agents.includes('urutan per tipe klien (DW/AN/AB urut')
  && agents.includes('tiap tipe mulai dari 1 tiap awal tahun'));
cek('tidak ada teks aturan urutan gabungan di AGENTS/tampilan',
  !agents.includes('urutan gabungan') && !app.includes('urutan gabungan'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: satu generator per (tahun,kode) + migrasi ==');
cek('satu penerbit: definisi + 4 titik panggil (buatKlienInternal + 3 Terapkan perbaikan)',
  (srv.match(/terbitkanNomorRegisterResmi\(/g) || []).length === 5);
cek('penghitung per (tahun,kode), upsert atomik ON CONFLICT(tahun, kode)',
  srv.includes('PRIMARY KEY (tahun, kode)')
  && srv.includes('ON CONFLICT(tahun, kode) DO UPDATE SET urut_terakhir = MAX(urut_terakhir, excluded.urut_terakhir - 1) + 1'));
cek('dasar lanjut hanya nomor terbesar tipe sama (p.kode === kode)',
  srv.includes('function urutTerbesarNomorResmi(tahun, kode)')
  && srv.includes('p.tahun === tahun && p.kode === kode'));
cek('migrasi v2.22 bangun ulang penghitung lama + benih per tipe, idempoten kolom kode',
  srv.includes('function migrateV222()') && srv.includes("cols.includes('kode')")
  && srv.includes('nomor_register_urut_v222'));
cek('wizard/ganti klien/POST klien lewat buatKlienInternal yang sama',
  (srv.match(/buatKlienInternal\(/g) || []).length >= 6
  && srv.includes("app.post('/api/registrasi/wizard-atomik'")
  && srv.includes("app.post('/api/registrasi/:id/ganti-klien'"));
cek('impor CSV tetap nomor file/REG-, tidak menerbitkan nomor resmi',
  srv.includes('noReg = `REG-${tahun}-') && srv.includes('noReg = `REG-${tahunIni}-'));

console.log('== Unit: format + bulan Romawi 12 bulan ==');
{
  const awalBlok = srv.indexOf('const BULAN_ROMAWI =');
  const blok = srv.slice(awalBlok, srv.indexOf('// v1.83 (tambahan Fayhsa)', awalBlok))
    + srv.slice(srv.indexOf('function formatNomorRegisterResmi'), srv.indexOf('// Urutan resmi terbesar'));
  const parseTglISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const f = new Function('parseTglISO', blok + '; return { formatNomorRegisterResmi, nomorRegisterResmi };')(parseTglISO);
  const romawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  cek('bulan Romawi Jan..Des benar + format NNNN/KODE/ROMAWI/TAHUN',
    romawi.every((r, i) => f.formatNomorRegisterResmi(1, 'DW', `2027-${String(i + 1).padStart(2, '0')}-05`) === `0001/DW/${r}/2027`));
  cek('pola resmi menerima DW/AN/AB, menolak REG-/nomor lama berkode layanan',
    !!f.nomorRegisterResmi('0001/AN/I/2027') && !!f.nomorRegisterResmi('0001/AB/I/2027')
    && !f.nomorRegisterResmi('REG-2027-000001'));
}

// ---------- Sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v222-'));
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
let portBerikut = 32222 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v222', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const POLA = /^\d{4}\/(DW|AN|AB)\/(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\/\d{4}$/;

console.log('== Sandbox segar: urutan per tipe + reset tahun ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Registrasi + Admin TU', reg.ok && admin.ok, `reg=${reg.status} admin=${admin.status}`);
    const buat = (body) => api(sv.base, reg.cookie, 'POST', '/api/klien', body);
    const dw = (nama, tgl) => buat({ nama, kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: tgl });
    const an = (nama, tgl) => buat({ nama, kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-06-01', tgl_daftar: tgl });
    const ab = (nama, tgl) => buat({ nama, kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2019-06-01', tgl_daftar: tgl });

    const d1 = await dw('Uji V222 Dewasa Satu', '2027-01-05');
    cek('Dewasa pertama 2027 = 0001/DW/I/2027', d1.ok && d1.json.no_registrasi === '0001/DW/I/2027', d1.teks.slice(0, 200));
    const a1 = await an('Uji V222 Anak Satu', '2027-01-06');
    cek('Anak pertama 2027 = 0001/AN/I/2027 (urutan terpisah, bukan 0002)',
      a1.ok && a1.json.no_registrasi === '0001/AN/I/2027', a1.teks.slice(0, 200));
    const b1 = await ab('Uji V222 Anak Bawah12 Satu', '2027-02-01');
    cek('Anak <12 pertama 2027 = 0001/AB/II/2027 (AB urutan sendiri)',
      b1.ok && b1.json.no_registrasi === '0001/AB/II/2027', b1.teks.slice(0, 200));
    const d2 = await dw('Uji V222 Dewasa Dua', '2027-03-01');
    cek('Dewasa kedua 2027 = 0002/DW/III/2027', d2.ok && d2.json.no_registrasi === '0002/DW/III/2027', d2.teks.slice(0, 200));
    const a2 = await an('Uji V222 Anak Dua', '2027-04-01');
    cek('Anak kedua 2027 = 0002/AN/IV/2027', a2.ok && a2.json.no_registrasi === '0002/AN/IV/2027', a2.teks.slice(0, 200));
    const b2 = await ab('Uji V222 Anak Bawah12 Dua', '2027-04-02');
    cek('Anak <12 kedua 2027 = 0002/AB/IV/2027', b2.ok && b2.json.no_registrasi === '0002/AB/IV/2027', b2.teks.slice(0, 200));

    const d28 = await dw('Uji V222 Dewasa 2028', '2028-01-03');
    const a28 = await an('Uji V222 Anak 2028', '2028-01-04');
    const b28 = await ab('Uji V222 Anak Bawah12 2028', '2028-01-05');
    cek('reset tahun berikutnya: DW/AN/AB 2028 kembali 0001 per tipe',
      d28.json.no_registrasi === '0001/DW/I/2028'
      && a28.json.no_registrasi === '0001/AN/I/2028'
      && b28.json.no_registrasi === '0001/AB/I/2028',
      [d28, a28, b28].map(r => r.json && r.json.no_registrasi).join(','));
    const d26 = await dw('Uji V222 Dewasa Des 2026', '2026-12-20');
    const a26 = await an('Uji V222 Anak Des 2026', '2026-12-21');
    cek('Desember 2026 titik awal per tipe: 0001/DW/XII/2026 + 0001/AN/XII/2026',
      d26.json.no_registrasi === '0001/DW/XII/2026' && a26.json.no_registrasi === '0001/AN/XII/2026',
      [d26, a26].map(r => r.json && r.json.no_registrasi).join(','));

    console.log('== Konkurensi: campuran DW+AN bersamaan ==');
    const paralel = await Promise.all([
      ...[1, 2, 3, 4, 5, 6].map(i => dw(`Uji V222 Paralel DW ${i}`, '2029-01-10')),
      ...[1, 2, 3, 4].map(i => an(`Uji V222 Paralel AN ${i}`, '2029-01-10')),
    ]);
    const nomorDW = paralel.slice(0, 6).map(r => r.json.no_registrasi).sort();
    const nomorAN = paralel.slice(6).map(r => r.json.no_registrasi).sort();
    cek('6 DW bersamaan 2029 = 0001..0006/DW/I/2029 tanpa duplikat',
      JSON.stringify(nomorDW) === JSON.stringify([1, 2, 3, 4, 5, 6].map(i => `000${i}/DW/I/2029`)), nomorDW.join(','));
    cek('4 AN bersamaan 2029 = 0001..0004/AN/I/2029 tanpa duplikat',
      JSON.stringify(nomorAN) === JSON.stringify([1, 2, 3, 4].map(i => `000${i}/AN/I/2029`)), nomorAN.join(','));

    console.log('== Nomor manual/historis: dihormati, tidak menaikkan tipe lain ==');
    const manual = await buat({ nama: 'Uji V222 Manual DW', kategori: 'Dewasa', jenis_program: 'PB',
      tgl_daftar: '2030-05-01', no_registrasi: '0010/DW/V/2030' });
    cek('nomor kiriman petugas dihormati apa adanya', manual.ok && manual.json.no_registrasi === '0010/DW/V/2030', manual.teks.slice(0, 200));
    const d30 = await dw('Uji V222 Dewasa Sesudah Manual', '2030-05-02');
    const a30 = await an('Uji V222 Anak 2030', '2030-05-02');
    cek('DW lanjut sesudah manual tipe sama (0011), AN tetap mulai 0001',
      d30.json.no_registrasi === '0011/DW/V/2030' && a30.json.no_registrasi === '0001/AN/V/2030',
      [d30, a30].map(r => r.json && r.json.no_registrasi).join(','));
    const hist = await buat({ nama: 'Uji V222 Historis AN', kategori: 'Anak', jenis_program: 'DIVERSI',
      tgl_lahir: '2012-06-01', tgl_daftar: '2031-06-01',
      no_registrasi: 'UJI-V222-HIST-1', no_register_lama: '0007/AN/VI/2031' });
    const a31 = await an('Uji V222 Anak Sesudah Historis', '2031-06-02');
    const d31 = await dw('Uji V222 Dewasa 2031', '2031-06-02');
    cek('nomor historis AN 0007 tidak diterbitkan ulang (AN lanjut 0008), DW 2031 mulai 0001',
      hist.ok && a31.json.no_registrasi === '0008/AN/VI/2031' && d31.json.no_registrasi === '0001/DW/VI/2031',
      [hist, a31, d31].map(r => r.json && r.json.no_registrasi).join(','));

    console.log('== Pintu wizard + ganti klien: generator yang sama ==');
    const wiz = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
      kunci_idempoten: 'uji-v222-wizard-1',
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 222', tgl_diterima: '2032-01-05' },
      klien: { nama: 'Uji V222 Wizard DW', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2032-01-05' },
    });
    const wizKlien = wiz.ok ? await api(sv.base, admin.cookie, 'GET', `/api/klien/${wiz.json.klien_id}`) : { json: {} };
    cek('wizard registrasi DW pertama 2032 = 0001/DW/I/2032',
      wiz.ok && wizKlien.json.no_registrasi === '0001/DW/I/2032',
      wiz.teks.slice(0, 200) + ' | ' + (wizKlien.json && wizKlien.json.no_registrasi));
    const a32 = await an('Uji V222 Anak 2032', '2032-01-06');
    const d32 = await dw('Uji V222 Dewasa Kedua 2032', '2032-01-07');
    cek('sesudah wizard: AN 2032 = 0001, DW berikutnya = 0002 (satu urutan per tipe lintas pintu)',
      a32.json.no_registrasi === '0001/AN/I/2032' && d32.json.no_registrasi === '0002/DW/I/2032',
      [a32, d32].map(r => r.json && r.json.no_registrasi).join(','));

    const wiz2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
      kunci_idempoten: 'uji-v222-wizard-2',
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 222', tgl_diterima: '2033-02-01' },
      klien: { nama: 'Uji V222 Salah Pilih DW', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2033-02-01' },
    });
    const ganti = wiz2.ok ? await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${wiz2.json.registrasi_id}/ganti-klien`, {
      alasan: 'uji v222 salah pilih',
      klien: { nama: 'Uji V222 Ganti AN', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2018-06-01', tgl_daftar: '2033-02-02' },
    }) : { ok: false, teks: wiz2.teks, json: {} };
    cek('ganti klien ke Anak baru = 0001/AN/II/2033 (generator sama, urutan AN sendiri)',
      ganti.ok && ganti.json.klien_baru && ganti.json.klien_baru.no_registrasi === '0001/AN/II/2033',
      ganti.teks.slice(0, 250));
    const d33 = await dw('Uji V222 Dewasa Kedua 2033', '2033-02-03');
    cek('DW 2033 berikutnya = 0002 (nomor klien salah pilih 0001/DW tetap terhitung, tidak dipakai ulang)',
      d33.json.no_registrasi === '0002/DW/II/2033', d33.teks.slice(0, 200));

    console.log('== Tampilan/pencarian + nomor lama tidak berubah ==');
    const cari = await api(sv.base, admin.cookie, 'GET', '/api/klien?q=' + encodeURIComponent('0001/AN/I/2027'));
    const rowsCari = Array.isArray(cari.json) ? cari.json : (cari.json.rows || []);
    cek('pencarian 0001/AN/I/2027 menemukan Anak pertama, format tampil sama',
      rowsCari.some(r => r.id === a1.json.id
        && (r.no_registrasi_tampil || r.no_registrasi) === '0001/AN/I/2027'),
      JSON.stringify(rowsCari.map(r => [r.id, r.no_registrasi, r.no_registrasi_tampil])));
    const profilD1 = await api(sv.base, admin.cookie, 'GET', `/api/klien/${d1.json.id}`);
    const profilHist = await api(sv.base, admin.cookie, 'GET', `/api/klien/${hist.json.id}`);
    cek('nomor terbit/historis tidak berubah sesudah penerbitan berikutnya',
      profilD1.json.no_registrasi === '0001/DW/I/2027'
      && profilHist.json.no_registrasi === 'UJI-V222-HIST-1'
      && profilHist.json.no_register_lama === '0007/AN/VI/2031',
      JSON.stringify([profilD1.json.no_registrasi, profilHist.json.no_registrasi, profilHist.json.no_register_lama]));
    cek('semua nomor hasil generator berpola NNNN/KODE/ROMAWI/TAHUN',
      [d1, a1, b1, d2, a2, b2, d28, a28, b28, d26, a26, d30, a30, a31, d31, a32, d32, d33]
        .every(r => POLA.test(r.json.no_registrasi || '')));
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const kolom = db.prepare('PRAGMA table_info(nomor_register_urut)').all().map(c => c.name);
    const baris2027 = db.prepare('SELECT kode, urut_terakhir FROM nomor_register_urut WHERE tahun=2027 ORDER BY kode').all();
    db.close();
    cek('penghitung DB segar berbentuk (tahun,kode), 2027 DW/AN/AB masing-masing 2',
      kolom.includes('kode')
      && JSON.stringify(baris2027.map(r => [r.kode, r.urut_terakhir]))
        === JSON.stringify([['AB', 2], ['AN', 2], ['DW', 2]]),
      JSON.stringify({ kolom, baris2027 }));
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('== Sandbox upgrade: penghitung gabungan lama -> per tipe ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  try {
    let reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const buat = (body) => api(sv.base, reg.cookie, 'POST', '/api/klien', body);
    const d26 = await buat({ nama: 'Uji V222 Upgrade DW 2026', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2026-12-20' });
    const a26 = await buat({ nama: 'Uji V222 Upgrade AN 2026', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-06-01', tgl_daftar: '2026-12-21' });
    const d27 = await buat({ nama: 'Uji V222 Upgrade DW 2027', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2027-01-05' });
    cek('pra-upgrade: nomor tercatat DW/AN 2026 + DW 2027 masing-masing 0001',
      d26.json.no_registrasi === '0001/DW/XII/2026'
      && a26.json.no_registrasi === '0001/AN/XII/2026'
      && d27.json.no_registrasi === '0001/DW/I/2027',
      [d26, a26, d27].map(r => r.json && r.json.no_registrasi).join(','));
    await sv.berhenti();
    // Bentuk DB lama v2.21: penghitung gabungan satu baris per tahun.
    const dbLama = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    dbLama.exec(`DROP TABLE nomor_register_urut;
      CREATE TABLE nomor_register_urut (
        tahun INTEGER PRIMARY KEY,
        urut_terakhir INTEGER NOT NULL DEFAULT 0
      );
      INSERT INTO nomor_register_urut (tahun, urut_terakhir) VALUES (2026, 2), (2027, 1);`);
    dbLama.close();

    sv = await jalankanServer(dir);
    reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const buat2 = (body) => api(sv.base, reg.cookie, 'POST', '/api/klien', body);
    const a27 = await buat2({ nama: 'Uji V222 Upgrade AN 2027', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-06-01', tgl_daftar: '2027-01-06' });
    cek('sesudah upgrade Anak pertama 2027 tetap 0001/AN/I/2027 (lantai gabungan lama tidak diterapkan)',
      a27.ok && a27.json.no_registrasi === '0001/AN/I/2027', a27.teks.slice(0, 200));
    const d27b = await buat2({ nama: 'Uji V222 Upgrade DW Kedua 2027', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2027-01-07' });
    const a26b = await buat2({ nama: 'Uji V222 Upgrade AN Kedua 2026', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-06-01', tgl_daftar: '2026-12-22' });
    const d26b = await buat2({ nama: 'Uji V222 Upgrade DW Kedua 2026', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2026-12-22' });
    cek('sesudah upgrade urutan lanjut per tipe tanpa duplikat (DW 2027 0002, AN/DW 2026 0002)',
      d27b.json.no_registrasi === '0002/DW/I/2027'
      && a26b.json.no_registrasi === '0002/AN/XII/2026'
      && d26b.json.no_registrasi === '0002/DW/XII/2026',
      [d27b, a26b, d26b].map(r => r.json && r.json.no_registrasi).join(','));
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const historis = db.prepare('SELECT no_registrasi FROM klien WHERE id IN (?, ?, ?) ORDER BY id')
      .all(d26.json.id, a26.json.id, d27.json.id).map(r => r.no_registrasi);
    const kolom = db.prepare('PRAGMA table_info(nomor_register_urut)').all().map(c => c.name);
    db.close();
    cek('migrasi upgrade: nomor historis utuh + tabel penghitung kini berkolom kode',
      JSON.stringify(historis) === JSON.stringify(['0001/DW/XII/2026', '0001/AN/XII/2026', '0001/DW/I/2027'])
      && kolom.includes('kode'),
      JSON.stringify({ historis, kolom }));

    await sv.berhenti();
    sv = await jalankanServer(dir);
    reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const b27 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Uji V222 Upgrade AB 2027', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2019-06-01', tgl_daftar: '2027-02-01' });
    cek('restart ulang idempoten: AB pertama 2027 = 0001/AB/II/2027, migrasi tidak mengulang',
      b27.ok && b27.json.no_registrasi === '0001/AB/II/2027', b27.teks.slice(0, 200));
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\nHasil v2.22: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
