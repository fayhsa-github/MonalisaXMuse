// Uji v2.25 — nomor HP paste dari WhatsApp dll langsung
// format kanonis 62xxxxxxxxxx: satu helper server
// normalisasiNoTelp + cermin persis browser, satu handler
// delegasi paste/input/blur untuk data-no-hp, permukaan
// lengkap (Profil Saya, Perbarui Nomor HP, pengingat wajib
// lapor, Admin Fonnte, Manajemen User, Wizard, penjamin,
// Data Perlu Perbaikan pf_no_hp, kontak anggota), simpan
// kanonis tiap jalur server, nomor tidak valid tidak
// dikarang, data lama + impor CSV tidak diubah, hak akses
// tidak dilonggarkan. Tanpa Playwright; fixture anonim,
// DB sandbox segar, Fonnte mock (tidak ada WA asli).
// Jalankan dari root salinan uji: node tools/test-v225.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
const fonnte = require('../lib/fonnte.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/fonnte.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.25 di arsip sesudah v2.24, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.25') > arsip.indexOf('## Definisi v2.24')
  && arsip.indexOf('## Definisi v2.25') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: nomor HP paste langsung kanonis (v2.25)',
  agents.includes('Nomor HP paste langsung kanonis (v2.25)')
  && agents.includes('data-no-hp'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

// ---------- Unit varian: server + cermin client persis ----------
console.log('== Unit: varian paste server + client ==');
const KANONIS = '6281200001234';
const VARIAN_VALID = [
  '+62 812-0000-1234', '6281200001234', '0812 0000 1234',
  '0812-0000-1234', '(+62) 812-0000-1234', '+62 (812) 0000.1234',
  '62 812 0000 1234', '081200001234', '0812.0000.1234',
  'wa.me/6281200001234', 'https://wa.me/6281200001234?text=Halo%20dunia',
  'https://www.wa.me/0812-0000-1234?x=1', 'wa.me/+6281200001234',
  '  +62 812 0000 1234  ',
];
const VARIAN_TIDAK_VALID = [
  '021-5483734', '08123', '628120000123456789', '', null, undefined,
  'halo 081200001234', 'Jl. Contoh No. 10', 'Hubungi 081200001234',
  'wa.me/0215483734', '+1 812 0000 1234', '81200001234',
];
for (const v of VARIAN_VALID) {
  cek(`server normalisasi ${JSON.stringify(v)} -> kanonis`,
    fonnte.normalisasiNoTelp(v) === KANONIS, fonnte.normalisasiNoTelp(v));
}
for (const v of VARIAN_TIDAK_VALID) {
  cek(`server tolak ${JSON.stringify(v)} (tidak dikarang)`,
    fonnte.normalisasiNoTelp(v) === null, fonnte.normalisasiNoTelp(v));
}
{
  const awal = app.indexOf('function normalisasiNoTelpV225');
  const barisBlur = "document.addEventListener('blur', tanganiInputNoHpV225, true);";
  const akhir = app.indexOf(barisBlur, awal) + barisBlur.length;
  const blok = app.slice(awal, akhir);
  const pendengar = {};
  const dokumenPalsu = { addEventListener: (ev, fn, opsi) => { pendengar[ev] = { fn, opsi }; } };
  class EventPalsu { constructor(jenis, opsi) { this.type = jenis; this.bubbles = !!(opsi && opsi.bubbles); } }
  const f = new Function('document', 'Event',
    blok + '; return { normalisasiNoTelpV225, tanganiInputNoHpV225 };')(dokumenPalsu, EventPalsu);
  cek('client cermin persis server untuk semua varian',
    VARIAN_VALID.every(v => f.normalisasiNoTelpV225(v) === fonnte.normalisasiNoTelp(v))
    && VARIAN_TIDAK_VALID.every(v => f.normalisasiNoTelpV225(v) === fonnte.normalisasiNoTelp(v)));
  cek('satu handler delegasi global paste+input+blur (blur capture)',
    pendengar.paste && pendengar.input && pendengar.blur
    && pendengar.paste.fn === f.tanganiInputNoHpV225
    && pendengar.input.fn === f.tanganiInputNoHpV225
    && pendengar.blur.fn === f.tanganiInputNoHpV225
    && pendengar.blur.opsi === true);
  const buatInput = (value, bertanda = true) => ({
    tagName: 'INPUT', value, disabled: false, readOnly: false,
    selectionStart: value.length, selectionEnd: value.length, terkirim: [],
    hasAttribute: (a) => bertanda && a === 'data-no-hp',
    dispatchEvent(ev) { this.terkirim.push(ev.type); return true; },
  });
  // Paste tautan wa.me + query ke isian kosong.
  const elPaste = buatInput('');
  let dicegah = false;
  f.tanganiInputNoHpV225({ type: 'paste', target: elPaste,
    clipboardData: { getData: () => 'https://wa.me/6281200001234?text=Halo' },
    preventDefault: () => { dicegah = true; } });
  cek('paste wa.me+query langsung kanonis + preventDefault + event input',
    elPaste.value === KANONIS && dicegah && elPaste.terkirim.join() === 'input',
    JSON.stringify(elPaste));
  // Paste +62 berformat menggantikan seleksi.
  const elPaste2 = buatInput('081200001234');
  elPaste2.selectionStart = 0; elPaste2.selectionEnd = elPaste2.value.length;
  f.tanganiInputNoHpV225({ type: 'paste', target: elPaste2,
    clipboardData: { getData: () => '+62 812-0000-1234' }, preventDefault: () => {} });
  cek('paste +62 berformat atas seleksi langsung kanonis', elPaste2.value === KANONIS);
  // Paste bukan nomor valid utuh: paste biasa, tidak dicegah.
  const elAlamat = buatInput('');
  let dicegahAlamat = false;
  f.tanganiInputNoHpV225({ type: 'paste', target: elAlamat,
    clipboardData: { getData: () => 'Jl. Contoh No. 10' },
    preventDefault: () => { dicegahAlamat = true; } });
  cek('paste alamat kontak dibiarkan (tidak dicegah, tidak dikarang)',
    elAlamat.value === '' && !dicegahAlamat);
  const elInput = buatInput('0812 0000 1234');
  f.tanganiInputNoHpV225({ type: 'input', target: elInput });
  cek('input 08 berformat langsung kanonis', elInput.value === KANONIS);
  const elBlur = buatInput('(+62) 812-0000-1234');
  f.tanganiInputNoHpV225({ type: 'blur', target: elBlur });
  cek('blur (+62) berformat langsung kanonis', elBlur.value === KANONIS);
  const elKantor = buatInput('021-5483734');
  f.tanganiInputNoHpV225({ type: 'blur', target: elKantor });
  cek('blur nomor kantor dibiarkan apa adanya', elKantor.value === '021-5483734');
  const elTanpaTanda = buatInput('0812 0000 1234', false);
  f.tanganiInputNoHpV225({ type: 'input', target: elTanpaTanda });
  cek('isian tanpa data-no-hp tidak disentuh handler',
    elTanpaTanda.value === '0812 0000 1234');
  const elNonaktif = buatInput('0812 0000 1234');
  elNonaktif.disabled = true;
  f.tanganiInputNoHpV225({ type: 'blur', target: elNonaktif });
  cek('isian disabled tidak disentuh handler', elNonaktif.value === '0812 0000 1234');
}

console.log('== Statis: permukaan + jalur server ==');
const PERMUKAAN = [
  ['Profil Saya mProfilNoTelp', 'id="mProfilNoTelp" type="tel" inputmode="tel" autocomplete="tel" data-no-hp'],
  ['Perbarui Nomor HP hpBaruKlien', 'id="hpBaruKlien" type="tel" inputmode="tel" data-no-hp'],
  ['pengingat wajib lapor wajlapHpKlien', 'id="wajlapHpKlien" type="tel" inputmode="tel" data-no-hp'],
  ['Admin Fonnte afUjiNomor', 'id="afUjiNomor" type="tel" inputmode="tel" data-no-hp'],
  ['Manajemen User uNoTelp', 'id="uNoTelp" type="tel" inputmode="tel" data-no-hp'],
  ['Wizard wHp', 'id="wHp" type="tel" inputmode="tel" data-no-hp'],
  ['form penjamin wPjTelp+mPjTelp', 'id="${p}Telp" type="tel" inputmode="tel" data-no-hp'],
  ['kontak anggota mAngKontak', 'id="mAngKontak" data-no-hp'],
];
for (const [nama, potong] of PERMUKAAN) cek(`permukaan ${nama} bertanda data-no-hp`, app.includes(potong));
cek('permukaan Data Perlu Perbaikan pf_no_hp tipe tel + data-no-hp',
  app.includes("['no_hp', 'No HP', 'tel']")
  && app.includes("const noHpAttr = key === 'no_hp' ? ' inputmode=\"tel\" data-no-hp' : '';")
  && app.includes("type === 'tel' ? 'tel'"));
cek('penjaminFormHTML dipakai wizard (wPj) + modal (mPj)',
  app.includes("penjaminFormHTML('wPj')") && app.includes("penjaminFormHTML('mPj')"));
cek('server satu helper kanonis-atau-mentah + jalur simpan memakainya',
  (srv.match(/function nomorHpKanonisAtauMentahV225\(/g) || []).length === 1
  && srv.includes('b.no_hp = nomorHpKanonisAtauMentahV225(b.no_hp)')
  && srv.includes('b.penjamin_hp = nomorHpKanonisAtauMentahV225(b.penjamin_hp)')
  && srv.includes("else if (f === 'no_hp') nilai = nomorHpKanonisAtauMentahV225(b.no_hp)")
  && srv.includes('out.no_telp = nomorHpKanonisAtauMentahV225(out.no_telp)')
  && srv.includes('nomorHpKanonisAtauMentahV225(b.penjamin_telp)')
  && srv.includes('nomorHpKanonisAtauMentahV225(d.penjamin_hp || d.penjamin_no_telp)')
  && srv.includes('nomorHpKanonisAtauMentahV225(b.kontak)'));
cek('Profil Saya tanpa pra-regex lama, penolakan tetap',
  srv.includes('const norm = fonnte.normalisasiNoTelp(b.no_telp);')
  && !srv.includes("const mentah = String(b.no_telp).trim().replace"));
cek('PUT no-hp fallback validasi lama + sama beda format tidak berubah',
  srv.includes('const kanonisNoHp = fonnte.normalisasiNoTelp(mentahNoHp);')
  && srv.includes('tidak_berubah: true'));
cek('impor CSV tidak diubah (nilai file apa adanya)',
  srv.includes("no_hp: val(r, 'no_hp') || null")
  && srv.includes("val(r, 'klien_no_hp') || null")
  && srv.includes("no_telp: val(r, 'penjamin_hp') || null"));

// ---------- Sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v225-'));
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
let portBerikut = 32225 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v225',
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

console.log('== Sandbox: simpan kanonis tiap jalur + hak akses ==');
{
  const dir = buatSandbox();
  const capture = path.join(dir, 'capture-wa.jsonl');
  const envMock = { FONNTE_TOKEN: 'token-mock-uji-v225', FONNTE_MOCK_MODE: 'sukses',
    FONNTE_MOCK_CAPTURE_FILE: capture };
  let sv = await jalankanServer(dir, envMock);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_uji225', password: 'uji12345', nama: 'PK Uji 225', peran: 'PK', seksi: 'BKD',
        nip: '199001012020012225', jabatan_fungsional: 'PK_MUDA',
        no_telp: '+62 (812) 0000-0222' });
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_lain225', password: 'uji12345', nama: 'PK Lain 225', peran: 'PK', seksi: 'BKD',
        nip: '199001012020012226', jabatan_fungsional: 'PK_MUDA' });
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'kepala225', password: 'uji12345', nama: 'Kepala Uji 225', peran: 'KEPALA', seksi: 'UMUM',
        nip: '199001012020012227' });
    const pk = await login(sv.base, 'pk_uji225', 'uji12345');
    const pkLain = await login(sv.base, 'pk_lain225', 'uji12345');
    const kepala = await login(sv.base, 'kepala225', 'uji12345');
    cek('login Admin TU + PK + PK lain + Kepala', admin.ok && pk.ok && pkLain.ok && kepala.ok,
      `admin=${admin.status} pk=${pk.status} lain=${pkLain.status} kepala=${kepala.status}`);

    const db = () => { const d = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
      d.exec('PRAGMA busy_timeout=10000'); return d; };
    const baca = (sql, ...p) => { const d = db(); const r = d.prepare(sql).get(...p); d.close(); return r; };
    const bacaSemua = (sql, ...p) => { const d = db(); const r = d.prepare(sql).all(...p); d.close(); return r; };

    // Manajemen User: buat kanonis, ubah wa.me kanonis, invalid ditolak.
    cek('Manajemen User buat: +62 berformat tersimpan kanonis',
      (baca("SELECT no_telp FROM users WHERE username='pk_uji225'") || {}).no_telp === '6281200000222');
    const ubahUser = await api(sv.base, admin.cookie, 'PUT', `/api/users/${pkLain.id}`,
      { no_telp: 'https://wa.me/6281200000233?text=x' });
    cek('Manajemen User ubah: wa.me+query tersimpan kanonis',
      ubahUser.ok && (baca('SELECT no_telp FROM users WHERE id=?', pkLain.id) || {}).no_telp === '6281200000233',
      JSON.stringify(ubahUser.json));
    const userInvalid = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'user_invalid225', password: 'uji12345', nama: 'User Invalid 225', peran: 'PK',
        seksi: 'BKD', nip: '199001012020012228', no_telp: '021-5483734' });
    cek('Manajemen User nomor kantor ditolak 400 (tidak dikarang)',
      userInvalid.status === 400
      && !baca("SELECT id FROM users WHERE username='user_invalid225'"));
    const kepalaBuatUser = await api(sv.base, kepala.cookie, 'POST', '/api/users',
      { username: 'user_kepala225', password: 'uji12345', nama: 'User Kepala 225', peran: 'PK',
        seksi: 'BKD', nip: '199001012020012229', no_telp: '081200000244' });
    cek('Kepala buat user tetap 403 (hak tidak dilonggarkan)', kepalaBuatUser.status === 403);

    // Profil Saya: wa.me diterima kanonis, invalid ditolak, akun lain 403.
    const profil = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { no_telp: 'https://wa.me/6281200000111?text=Halo' });
    cek('Profil Saya wa.me+query tersimpan kanonis',
      profil.ok && profil.json.user.no_telp === '6281200000111', JSON.stringify(profil.json));
    const profilInvalid = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { no_telp: '021-5483734' });
    cek('Profil Saya nomor kantor tetap ditolak 400, nomor lama utuh',
      profilInvalid.status === 400
      && (baca('SELECT no_telp FROM users WHERE id=?', pk.id) || {}).no_telp === '6281200000111');
    const profilLain = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { id: pkLain.id, no_telp: '081200000999' });
    cek('Profil Saya akun lain tetap 403', profilLain.status === 403);

    // Buat klien (wizard/buatKlienInternal): klien + penjamin kiriman kanonis.
    const buatKlien = await api(sv.base, admin.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 225', kategori: 'Dewasa', no_hp: '0812 0000 0333',
        penjamin_nama: 'Penjamin Uji 225', penjamin_hubungan: 'Istri',
        penjamin_hp: 'wa.me/6281200000444' });
    const kid = buatKlien.json && buatKlien.json.id;
    cek('buat klien: no_hp 08 berformat tersimpan kanonis',
      buatKlien.ok && (baca('SELECT no_hp FROM klien WHERE id=?', kid) || {}).no_hp === '6281200000333',
      JSON.stringify(buatKlien.json));
    cek('buat klien: penjamin kiriman wa.me tersimpan kanonis',
      (baca('SELECT no_telp FROM penjamin WHERE klien_id=? ORDER BY id DESC', kid) || {}).no_telp === '6281200000444');
    const buatKantor = await api(sv.base, admin.cookie, 'POST', '/api/klien',
      { nama: 'Klien Kantor Uji 225', kategori: 'Dewasa', no_hp: '021-1234567' });
    const kidKantor = buatKantor.json && buatKantor.json.id;
    cek('buat klien nomor kantor simpan apa adanya (tidak dikarang)',
      buatKantor.ok && (baca('SELECT no_hp FROM klien WHERE id=?', kidKantor) || {}).no_hp === '021-1234567',
      JSON.stringify(buatKantor.json));
    const pkBuatKlien = await api(sv.base, pk.cookie, 'POST', '/api/klien',
      { nama: 'Klien PK Uji 225', kategori: 'Dewasa', no_hp: '081200000355' });
    cek('PK buat klien tetap 403', pkBuatKlien.status === 403);

    // Ubah Data identitas: kanonis + sama beda format tanpa riwayat duplikat.
    const ubahData = await api(sv.base, admin.cookie, 'PUT', `/api/klien/${kid}`,
      { no_hp: '(+62) 812-0000-0555' });
    cek('Ubah Data identitas: (+62) berformat tersimpan kanonis',
      ubahData.ok && (baca('SELECT no_hp FROM klien WHERE id=?', kid) || {}).no_hp === '6281200000555',
      JSON.stringify(ubahData.json));
    const ubahSama = await api(sv.base, admin.cookie, 'PUT', `/api/klien/${kid}`,
      { no_hp: '081200000555' });
    const detail1 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kid}`)).json || {};
    const lama1 = (detail1.riwayat_no_hp || []).filter(r => !r.aktif).map(r => r.no_hp);
    cek('Ubah Data nomor sama beda format: tetap kanonis, riwayat lama hanya nomor sebelumnya',
      ubahSama.ok
      && (baca('SELECT no_hp FROM klien WHERE id=?', kid) || {}).no_hp === '6281200000555'
      && lama1.join() === '6281200000333', JSON.stringify(lama1));
    const pkUbahData = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kid}`,
      { no_hp: '081200000566' });
    cek('PK Ubah Data identitas tetap 403', pkUbahData.status === 403);

    // Penjamin tambah/ubah: kanonis; invalid apa adanya; PK 403.
    const tambahPj = await api(sv.base, admin.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Tambah Uji 225', hubungan: 'Ibu', no_telp: '0812.0000.0666' });
    const pjId = tambahPj.json && tambahPj.json.id;
    cek('tambah penjamin: 08 bertitik tersimpan kanonis',
      tambahPj.ok && (baca('SELECT no_telp FROM penjamin WHERE id=?', pjId) || {}).no_telp === '6281200000666',
      JSON.stringify(tambahPj.json));
    const ubahPj = await api(sv.base, admin.cookie, 'PUT', `/api/klien/${kid}/penjamin/${pjId}`,
      { nama: 'Penjamin Tambah Uji 225', hubungan: 'Ibu',
        no_telp: 'https://wa.me/6281200000677?text=x' });
    cek('ubah penjamin: wa.me+query tersimpan kanonis',
      ubahPj.ok && (baca('SELECT no_telp FROM penjamin WHERE id=?', pjId) || {}).no_telp === '6281200000677',
      JSON.stringify(ubahPj.json));
    const tambahPjKantor = await api(sv.base, admin.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Kantor Uji 225', hubungan: 'Ayah', no_telp: '021-999888' });
    cek('tambah penjamin nomor kantor simpan apa adanya',
      tambahPjKantor.ok
      && (baca('SELECT no_telp FROM penjamin WHERE id=?', tambahPjKantor.json.id) || {}).no_telp === '021-999888');
    const pkTambahPj = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin PK Uji 225', hubungan: 'Ibu', no_telp: '081200000688' });
    cek('PK tambah penjamin tetap 403', pkTambahPj.status === 403);

    // Penjamin kiriman Litmas.
    const buatLitmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas',
      { klien_id: kidKantor, jenis_litmas: 'PB', pemohon: 'Lapas Uji 225',
        tgl_diterima: '2026-12-15', penjamin_nama: 'Penjamin Litmas Uji 225',
        penjamin_hubungan: 'Istri', penjamin_telp: '+62 812-0000-0777' });
    cek('penjamin kiriman Litmas: +62 berformat tersimpan kanonis',
      buatLitmas.ok
      && (baca("SELECT no_telp FROM penjamin WHERE nama='Penjamin Litmas Uji 225'") || {}).no_telp === '6281200000777',
      JSON.stringify(buatLitmas.json));

    // Fixture Aktif Bimbingan nomor format lama (data lama utuh).
    const d0 = db();
    const kidAktif = d0.prepare(
      `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir,tgl_daftar,no_hp)
       VALUES ('Klien Aktif Uji 225','Dewasa','REG-2026-2251','PB.2251/2026','PB',?,'Pembimbingan','2026-01-15','2028-01-15','2026-01-10','081200000888')`)
      .run(pk.id).lastInsertRowid;
    d0.prepare(
      `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
       VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif','2026-01-15','2028-01-15')`).run(kidAktif, pk.id);
    d0.prepare(
      `INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
       VALUES (?,'Wajib Lapor','2026-11-20','Hadir uji 225','Hadir','2026-11-20')`).run(kidAktif);
    d0.prepare(
      `INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status) VALUES (?,'Penjamin Aktif Uji 225','Istri','0812 0000 0999','Aktif')`).run(kidAktif);
    const kidLama = d0.prepare(
      `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,status,no_hp)
       VALUES ('Klien Lama Uji 225','Dewasa','REG-2026-2252','PB','Pembimbingan','0812 0000 9999')`)
      .run().lastInsertRowid;
    d0.close();
    await api(sv.base, admin.cookie, 'GET', `/api/klien/${kidLama}`);
    cek('data lama dibaca tidak diubah massal (format lama utuh)',
      (baca('SELECT no_hp FROM klien WHERE id=?', kidLama) || {}).no_hp === '0812 0000 9999'
      && (baca('SELECT no_hp FROM klien WHERE id=?', kidAktif) || {}).no_hp === '081200000888');

    // PUT no-hp: sama beda format tidak berubah.
    const riwayatSebelum = bacaSemua('SELECT no_hp FROM riwayat_no_hp_klien WHERE klien_id=?', kidAktif).length;
    const samaFormat = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: 'https://wa.me/6281200000888?text=x' });
    cek('PUT no-hp nomor sama beda format = tidak berubah, riwayat utuh',
      samaFormat.ok && samaFormat.json.tidak_berubah === true
      && samaFormat.json.no_hp === '081200000888'
      && (baca('SELECT no_hp FROM klien WHERE id=?', kidAktif) || {}).no_hp === '081200000888'
      && bacaSemua('SELECT no_hp FROM riwayat_no_hp_klien WHERE klien_id=?', kidAktif).length === riwayatSebelum,
      JSON.stringify(samaFormat.json));
    const pkLainNoHp = await api(sv.base, pkLain.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: '081200001111' });
    const kepalaNoHp = await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: '081200001111' });
    cek('PUT no-hp PK lain + Kepala tetap 403',
      pkLainNoHp.status === 403 && kepalaNoHp.status === 403,
      `${pkLainNoHp.status}/${kepalaNoHp.status}`);
    const gantiNoHp = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: '+62 812-0000-1111' });
    const detailAktif = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kidAktif}`)).json || {};
    cek('PUT no-hp nomor baru kanonis + nomor lama masuk riwayat utuh',
      gantiNoHp.ok && gantiNoHp.json.no_hp === '6281200001111'
      && (detailAktif.riwayat_no_hp || []).some(r => !r.aktif && r.no_hp === '081200000888'),
      JSON.stringify(gantiNoHp.json));
    const kantorNoHp = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: '021-5483734' });
    cek('PUT no-hp nomor kantor fallback validasi lama (ringkas apa adanya, tidak dikarang)',
      kantorNoHp.ok && kantorNoHp.json.no_hp === '0215483734', JSON.stringify(kantorNoHp.json));
    const balikNoHp = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: 'wa.me/6281200001111' });
    const invalidNoHp = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidAktif}/no-hp`,
      { no_hp: 'halo' });
    cek('PUT no-hp balik wa.me kanonis; teks invalid ditolak 400',
      balikNoHp.ok && balikNoHp.json.no_hp === '6281200001111' && invalidNoHp.status === 400);

    // Pengingat wajib lapor: target kanonis dari format tersimpan apa pun.
    const ingatKlien = await api(sv.base, pk.cookie, 'POST',
      `/api/klien/${kidAktif}/wajib-lapor/pengingat`, { penerima: 'klien' });
    const ingatPenjamin = await api(sv.base, pk.cookie, 'POST',
      `/api/klien/${kidAktif}/wajib-lapor/pengingat`, { penerima: 'penjamin' });
    const tangkapan = bacaCapture(capture);
    cek('pengingat wajib lapor klien terkirim mock ke target kanonis',
      ingatKlien.ok && ingatKlien.json.ok === true
      && tangkapan.some(t => t.target === '6281200001111'),
      JSON.stringify(ingatKlien.json));
    cek('pengingat wajib lapor penjamin format lama terkirim mock ke target kanonis',
      ingatPenjamin.ok && ingatPenjamin.json.ok === true
      && tangkapan.some(t => t.target === '6281200000999'),
      JSON.stringify(ingatPenjamin.json));
    const ingatPkLain = await api(sv.base, pkLain.cookie, 'POST',
      `/api/klien/${kidAktif}/wajib-lapor/pengingat`, { penerima: 'klien' });
    const ingatKepala = await api(sv.base, kepala.cookie, 'POST',
      `/api/klien/${kidAktif}/wajib-lapor/pengingat`, { penerima: 'klien' });
    cek('pengingat wajib lapor PK lain + Kepala tetap 403',
      ingatPkLain.status === 403 && ingatKepala.status === 403);

    // Uji Fonnte: wa.me kanonis, invalid ditolak, PK 403.
    const ujiFonnte = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
      { nomor: 'https://wa.me/6281200002222?text=x' });
    cek('uji Fonnte wa.me+query target kanonis (mock)',
      ujiFonnte.ok && ujiFonnte.json.target === '6281200002222'
      && bacaCapture(capture).some(t => t.target === '6281200002222'),
      JSON.stringify(ujiFonnte.json));
    const ujiInvalid = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
      { nomor: '021-5483734' });
    const ujiPk = await api(sv.base, pk.cookie, 'POST', '/api/admin-fonnte/uji',
      { nomor: '081200002222' });
    cek('uji Fonnte nomor kantor ditolak 400; PK tetap 403',
      ujiInvalid.status === 400 && ujiPk.status === 403);

    // Data Perlu Perbaikan: edit pf_no_hp kanonis + terapkan kanonis.
    const d1 = db();
    const perbId = d1.prepare(
      `INSERT INTO perbaikan_data (jenis,status,alasan,data_json,sumber,nama,no_register)
       VALUES ('KLIEN','MENUNGGU','uji v225',?,'uji','Klien Perbaikan Uji 225','')`)
      .run(JSON.stringify({ nama: 'Klien Perbaikan Uji 225', kategori: 'Dewasa',
        jenis_program: 'PB', no_hp: '0812 0000 3333',
        penjamin_nama: 'Penjamin Perbaikan Uji 225', penjamin_hubungan: 'Ibu',
        penjamin_hp: '081200004444' })).lastInsertRowid;
    d1.close();
    const pkPerb = await api(sv.base, pk.cookie, 'PUT', `/api/perbaikan/${perbId}`,
      { data: { no_hp: '081200003333' } });
    cek('Data Perlu Perbaikan edit oleh PK tetap 403', pkPerb.status === 403);
    const editPerb = await api(sv.base, admin.cookie, 'PUT', `/api/perbaikan/${perbId}`,
      { data: { no_hp: 'wa.me/6281200003333?text=x', penjamin_hp: '+62 (812) 0000-4444' } });
    const dataPerb = JSON.parse((baca('SELECT data_json FROM perbaikan_data WHERE id=?', perbId) || {}).data_json || '{}');
    cek('Data Perlu Perbaikan edit nomor tersimpan kanonis di data_json',
      editPerb.ok && dataPerb.no_hp === '6281200003333' && dataPerb.penjamin_hp === '6281200004444',
      JSON.stringify(dataPerb));
    const terapkan = await api(sv.base, admin.cookie, 'POST', `/api/perbaikan/${perbId}/selesaikan`, {});
    const kidPerb = terapkan.json && terapkan.json.hasil && terapkan.json.hasil.klien_id;
    cek('Data Perlu Perbaikan terapkan: klien + penjamin kanonis',
      terapkan.ok
      && (baca('SELECT no_hp FROM klien WHERE id=?', kidPerb) || {}).no_hp === '6281200003333'
      && (baca("SELECT no_telp FROM penjamin WHERE nama='Penjamin Perbaikan Uji 225'") || {}).no_telp === '6281200004444',
      JSON.stringify(terapkan.json));

    // Kontak anggota kelompok: utuh nomor kanonis, alamat/teks utuh.
    const kelompok = await api(sv.base, admin.cookie, 'POST', '/api/kelompok-layanan',
      { tingkat: 'UPT', nama: 'Kelompok Uji 225' });
    const kelId = kelompok.json && kelompok.json.id;
    const anggota1 = await api(sv.base, admin.cookie, 'POST', `/api/kelompok-layanan/${kelId}/anggota`,
      { unsur: 'RT', nama_anggota: 'Anggota Uji 225', peran: 'Ketua',
        kontak: 'https://wa.me/6281200005555?text=x' });
    const anggota2 = await api(sv.base, admin.cookie, 'POST', `/api/kelompok-layanan/${kelId}/anggota`,
      { unsur: 'RW', nama_anggota: 'Anggota Alamat Uji 225', peran: 'Anggota',
        kontak: 'Jl. Contoh No. 10, RT 01' });
    const anggota3 = await api(sv.base, admin.cookie, 'POST', `/api/kelompok-layanan/${kelId}/anggota`,
      { unsur: 'Babinsa', nama_anggota: 'Anggota Teks Uji 225', peran: 'Anggota',
        kontak: 'Hubungi 081200005555' });
    cek('kontak anggota utuh nomor wa.me tersimpan kanonis',
      anggota1.ok && (baca('SELECT kontak FROM kelompok_anggota WHERE id=?', anggota1.json.id) || {}).kontak === '6281200005555');
    cek('kontak anggota alamat + teks berisi nomor apa adanya',
      anggota2.ok && anggota3.ok
      && (baca('SELECT kontak FROM kelompok_anggota WHERE id=?', anggota2.json.id) || {}).kontak === 'Jl. Contoh No. 10, RT 01'
      && (baca('SELECT kontak FROM kelompok_anggota WHERE id=?', anggota3.json.id) || {}).kontak === 'Hubungi 081200005555');
    const pkAnggota = await api(sv.base, pk.cookie, 'POST', `/api/kelompok-layanan/${kelId}/anggota`,
      { unsur: 'RT', kontak: '081200005555' });
    cek('PK tambah anggota kelompok tetap 403', pkAnggota.status === 403);

    // Impor CSV tidak diubah: nomor file apa adanya.
    const csv = 'nama,kategori,jenis_program,no_hp,penjamin_nama,penjamin_hubungan,penjamin_hp\n'
      + 'Klien Impor Uji 225,Dewasa,PB,"0812 0000 8888",Penjamin Impor Uji 225,Ibu,"+62 812-0000-8889"\n';
    const form = new FormData();
    form.append('file', new Blob([csv], { type: 'text/csv' }), 'impor-uji-225.csv');
    const rImpor = await fetch(sv.base + '/api/import/klien',
      { method: 'POST', headers: { Cookie: admin.cookie }, body: form });
    const imporJson = await rImpor.json().catch(() => ({}));
    cek('impor CSV nomor file apa adanya (tidak dikanoniskan)',
      rImpor.ok
      && (baca("SELECT no_hp FROM klien WHERE nama='Klien Impor Uji 225'") || {}).no_hp === '0812 0000 8888'
      && (baca("SELECT no_telp FROM penjamin WHERE nama='Penjamin Impor Uji 225'") || {}).no_telp === '+62 812-0000-8889',
      JSON.stringify(imporJson).slice(0, 300));

    // App tersaji memuat versi + handler.
    const appSaji = await (await fetch(sv.base + '/app.js')).text();
    cek('app.js tersaji v2.25 + handler data-no-hp',
      appSaji.includes("const APP_VERSION = 'v2.85';")
      && appSaji.includes('function tanganiInputNoHpV225'));
  } finally {
    await sv.berhenti();
  }

  // Restart di DB sandbox yang sama: data lama format lama tetap utuh.
  sv = await jalankanServer(dir, envMock);
  try {
    const admin2 = await login(sv.base, 'admin', 'admin123');
    const d = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    d.exec('PRAGMA busy_timeout=10000');
    const lama = d.prepare("SELECT no_hp FROM klien WHERE nama='Klien Lama Uji 225'").get();
    const impor = d.prepare("SELECT no_hp FROM klien WHERE nama='Klien Impor Uji 225'").get();
    d.close();
    cek('restart: data lama + impor format lama utuh (tanpa migrasi massal)',
      admin2.ok && lama && lama.no_hp === '0812 0000 9999'
      && impor && impor.no_hp === '0812 0000 8888',
      JSON.stringify({ lama, impor }));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil v2.25: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
