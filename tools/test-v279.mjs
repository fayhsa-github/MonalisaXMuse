// Uji v2.79 — Verifikasi 2 Langkah pilihan Profil Saya:
// TOTP lokal + QR lokal, aktivasi berkode benar, login setengah
// jalan tidak bisa API, anti pakai ulang, kode cadangan sekali
// pakai, kunci sesudah 5 kode salah, matikan berpassword+kode,
// reset Admin TU, audit tanpa rahasia/kode. Data samaran,
// sandbox kosong. Jalankan: node tools/test-v279.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const totp = require('../lib/totp-v279.js');
const jsQR = require('../lib/jsqr.js');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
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
cek('node --check server/app/lib', nodeCheck('server.js') && nodeCheck('public/app.js')
  && nodeCheck('lib/totp-v279.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.79 di arsip sesudah v2.78 + aturan hidup 2FA pilihan',
  arsip.indexOf('## Definisi v2.79') > arsip.indexOf('## Definisi v2.78')
  && agents.includes('Verifikasi 2 Langkah pilihan Profil Saya (v2.79'));
cek('seksi Profil Saya + langkah kode login + reset Manajemen User',
  app.includes('<h3>Verifikasi 2 Langkah</h3>')
  && app.includes('function tampilLangkah2faV279()')
  && app.includes('function submitKode2faV279()')
  && app.includes('function askReset2faV279(id, nama)')
  && app.includes("u.dua_fa_aktif ? '<span class=\"badge info\">2FA aktif</span>'")
  && css.includes('.dua-fa-qr{'));
cek('server: tabel user_2fa + sesi setengah jalan tanpa userId + audit tanpa rahasia',
  srv.includes('CREATE TABLE IF NOT EXISTS user_2fa')
  && srv.includes('req.session.pending2faUserId = u.id')
  && srv.includes("app.post('/api/login/2fa'")
  && srv.includes("app.post('/api/users/:id/reset-2fa', requireAuth, requireAdminTuSaja('ubah')")
  && srv.includes('rahasia dan kode tidak dicatat'));
cek('tanpa dependensi baru', !readFileSync('package.json', 'utf8').includes('otpauth')
  && !readFileSync('package.json', 'utf8').includes('qrcode'));

// TOTP vektor RFC 6238: rahasia ASCII "12345678901234567890",
// T=59 detik (counter 1) kode 8 digit 94287082 -> 6 digit 287082.
const rahasiaRfc = totp.base32Encode(Buffer.from('12345678901234567890'));
cek('TOTP sesuai vektor RFC 6238',
  totp.hotp(rahasiaRfc, 1) === '287082'
  && totp.verifikasiTotp(rahasiaRfc, '287082', 59000) === 1
  && totp.verifikasiTotp(rahasiaRfc, '000000', 59000) === -1);
// QR lokal terbaca jsQR vendor persis URL otpauth-nya.
{
  const url = totp.urlOtpauth({ penerbit: 'MONALISA', akun: 'pk_uji', rahasia: totp.buatRahasia() });
  const m = totp.qrMatriks(url), n = m.length, skala = 8, tepi = 4, W = (n + tepi * 2) * skala;
  const data = new Uint8ClampedArray(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const r = Math.floor(y / skala) - tepi, c = Math.floor(x / skala) - tepi;
    const v = (r >= 0 && c >= 0 && r < n && c < n && m[r][c]) ? 0 : 255;
    const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  const hasil = jsQR(data, W, W);
  cek('QR lokal terbaca persis URL otpauth', !!hasil && hasil.data === url);
}

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v279-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32950 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v279-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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
async function mentahLogin(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  return { ok: r.ok, status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let h = await mentahLogin(base, username, password);
  if (!h.ok) h = await mentahLogin(base, username, password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentahLogin(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentahLogin(base, username, password + 'X1');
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
  return { ok: r.ok, status: r.status, json, teks,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; ') || cookie };
}
function kodeSalah(rahasia) {
  const sah = new Set();
  const n = totp.counterSekarang();
  for (const c of [n - 1, n, n + 1, n + 2]) sah.add(totp.hotp(rahasia, c));
  for (let i = 0; i < 1000000; i++) {
    const k = String(i).padStart(6, '0');
    if (!sah.has(k)) return k;
  }
  return '000000';
}

console.log('== Sandbox v2.79 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, nip] of [
      ['pk_2fa279', 'PK DuaFA 279', '199001012020012791'],
      ['pk_kunci279', 'PK Kunci 279', '199001012020012792']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_2fa279', 'uji12345');
  cek('login tanpa 2FA langsung masuk seperti sebelumnya',
    pk.ok && !!pk.body.user && !pk.body.perlu_2fa);

  const status0 = await api(sv.base, pk.cookie, 'GET', '/api/profil/verifikasi-2-langkah');
  cek('status awal belum aktif, tanpa rahasia',
    status0.ok && status0.json.aktif === false && !('rahasia' in status0.json));

  const mulai = await api(sv.base, pk.cookie, 'POST', '/api/profil/verifikasi-2-langkah/mulai');
  const rahasia = mulai.json && mulai.json.rahasia;
  cek('penyiapan memberi QR + kunci sekali',
    mulai.ok && /^[A-Z2-7]{32}$/.test(rahasia || '')
    && String(mulai.json.qr_svg || '').includes('<svg')
    && String(mulai.json.url || '').startsWith('otpauth://totp/'));

  const aktifSalah = await api(sv.base, pk.cookie, 'POST',
    '/api/profil/verifikasi-2-langkah/aktifkan', { kode: kodeSalah(rahasia) });
  cek('aktivasi menolak kode salah', aktifSalah.status === 400, aktifSalah.status);

  const counterAktivasi = totp.counterSekarang();
  const aktif = await api(sv.base, pk.cookie, 'POST',
    '/api/profil/verifikasi-2-langkah/aktifkan',
    { kode: totp.hotp(rahasia, counterAktivasi) });
  const cadangan = (aktif.json && aktif.json.kode_cadangan) || [];
  cek('aktivasi kode benar + 8 kode cadangan tampil sekali',
    aktif.ok && aktif.json.aktif === true && cadangan.length === 8
    && cadangan.every(k => totp.tampakKodeCadangan(k)), aktif.status);

  const status1 = await api(sv.base, pk.cookie, 'GET', '/api/profil/verifikasi-2-langkah');
  const mulaiLagi = await api(sv.base, pk.cookie, 'POST', '/api/profil/verifikasi-2-langkah/mulai');
  cek('status aktif tanpa rahasia lagi + penyiapan ulang ditolak',
    status1.json.aktif === true && status1.json.sisa_kode_cadangan === 8
    && !status1.teks.includes(rahasia) && mulaiLagi.status === 400);

  // Login ber-2FA: password benar -> sesi setengah jalan.
  const setengah = await mentahLogin(sv.base, 'pk_2fa279', 'uji12345X1');
  cek('password benar meminta langkah kode, belum ada user',
    setengah.ok && setengah.body.perlu_2fa === true && !setengah.body.user);
  const meSetengah = await api(sv.base, setengah.cookie, 'GET', '/api/me');
  const klienSetengah = await api(sv.base, setengah.cookie, 'GET', '/api/klien');
  const profilSetengah = await api(sv.base, setengah.cookie, 'GET', '/api/profil');
  cek('sesi setengah jalan tidak bisa mengakses API apa pun',
    meSetengah.status === 401 && klienSetengah.status === 401
    && profilSetengah.status === 401,
    [meSetengah.status, klienSetengah.status, profilSetengah.status].join(','));

  const kodeLogin = totp.hotp(rahasia, counterAktivasi + 1);
  const salahDulu = await api(sv.base, setengah.cookie, 'POST', '/api/login/2fa',
    { kode: kodeSalah(rahasia) });
  const tuntas = await api(sv.base, setengah.cookie, 'POST', '/api/login/2fa',
    { kode: kodeLogin });
  cek('kode salah ditolak, kode benar menuntaskan login',
    salahDulu.status === 401 && tuntas.ok && !!tuntas.json.user, tuntas.status);

  // Kode yang sama tidak bisa dipakai ulang.
  const setengah2 = await mentahLogin(sv.base, 'pk_2fa279', 'uji12345X1');
  const ulang = await api(sv.base, setengah2.cookie, 'POST', '/api/login/2fa',
    { kode: kodeLogin });
  cek('kode TOTP tidak bisa dipakai ulang', ulang.status === 401, ulang.status);
  const pakaiCadangan = await api(sv.base, setengah2.cookie, 'POST', '/api/login/2fa',
    { kode: cadangan[0] });
  cek('kode cadangan menuntaskan login + sisa berkurang',
    pakaiCadangan.ok && pakaiCadangan.json.sisa_kode_cadangan === 7,
    pakaiCadangan.status);
  const setengah3 = await mentahLogin(sv.base, 'pk_2fa279', 'uji12345X1');
  const cadanganUlang = await api(sv.base, setengah3.cookie, 'POST', '/api/login/2fa',
    { kode: cadangan[0] });
  cek('kode cadangan sekali pakai saja', cadanganUlang.status === 401,
    cadanganUlang.status);
  await api(sv.base, setengah3.cookie, 'POST', '/api/login/2fa/batal');

  // Matikan: password salah ditolak, password + kode cadangan benar.
  const sesiPk = await login(sv.base, 'pk_2fa279', 'uji12345X1').catch(() => null);
  // login() biasa berhenti di perlu_2fa; tuntaskan dengan cadangan[1].
  let cookiePk = pk.cookie;
  if (sesiPk && sesiPk.body && sesiPk.body.perlu_2fa) {
    const t = await api(sv.base, sesiPk.cookie, 'POST', '/api/login/2fa',
      { kode: cadangan[1] });
    cookiePk = t.cookie;
  }
  const matiPwSalah = await api(sv.base, cookiePk, 'POST',
    '/api/profil/verifikasi-2-langkah/matikan',
    { password: 'salah123', kode: cadangan[2] });
  const mati = await api(sv.base, cookiePk, 'POST',
    '/api/profil/verifikasi-2-langkah/matikan',
    { password: 'uji12345X1', kode: cadangan[2] });
  cek('matikan wajib password benar + kode benar',
    matiPwSalah.status === 400 && mati.ok && mati.json.aktif === false,
    [matiPwSalah.status, mati.status].join(','));
  const langsungLagi = await mentahLogin(sv.base, 'pk_2fa279', 'uji12345X1');
  cek('sesudah dimatikan login password saja lagi',
    langsungLagi.ok && !!langsungLagi.body.user && !langsungLagi.body.perlu_2fa);

  // Kunci sesudah 5 kode salah + reset Admin TU (pengguna kedua).
  const pk2 = await login(sv.base, 'pk_kunci279', 'uji12345');
  const mulai2 = await api(sv.base, pk2.cookie, 'POST', '/api/profil/verifikasi-2-langkah/mulai');
  const rahasia2 = mulai2.json.rahasia;
  const counter2 = totp.counterSekarang();
  await api(sv.base, pk2.cookie, 'POST', '/api/profil/verifikasi-2-langkah/aktifkan',
    { kode: totp.hotp(rahasia2, counter2) });
  const daftarUser = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const barisPk2 = (daftarUser.json || []).find(u => u.username === 'pk_kunci279');
  cek('Manajemen User menandai 2FA aktif tanpa rahasia',
    !!barisPk2 && barisPk2.dua_fa_aktif === true
    && !daftarUser.teks.includes(rahasia2));
  const resetOlehPk = await api(sv.base, langsungLagi.cookie, 'POST',
    `/api/users/${barisPk2.id}/reset-2fa`);
  cek('reset 2FA bukan Admin TU ditolak', resetOlehPk.status === 403,
    resetOlehPk.status);

  const setengahKunci = await mentahLogin(sv.base, 'pk_kunci279', 'uji12345X1');
  let terakhir = null;
  for (let i = 0; i < 5; i++) {
    terakhir = await api(sv.base, setengahKunci.cookie, 'POST', '/api/login/2fa',
      { kode: kodeSalah(rahasia2) });
  }
  const benarSaatKunci = await api(sv.base, setengahKunci.cookie, 'POST',
    '/api/login/2fa', { kode: totp.hotp(rahasia2, counter2 + 1) });
  cek('5 kode salah mengunci, kode benar pun ditolak selama kunci',
    terakhir.status === 401 && terakhir.json.terkunci === true
    && benarSaatKunci.status === 401,
    [terakhir.status, benarSaatKunci.status].join(','));

  const reset = await api(sv.base, admin.cookie, 'POST',
    `/api/users/${barisPk2.id}/reset-2fa`);
  const sesudahReset = await mentahLogin(sv.base, 'pk_kunci279', 'uji12345X1');
  cek('reset Admin TU: login password saja + bisa aktivasi ulang',
    reset.ok && reset.json.sebelumnya_aktif === true
    && sesudahReset.ok && !!sesudahReset.body.user
    && !sesudahReset.body.perlu_2fa, reset.status);

  // Audit + DB: rahasia/kode/cadangan tidak pernah tercatat.
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const audit = dbUji.prepare(
    "SELECT aksi, detail, entitas_label FROM audit_log WHERE detail LIKE '%2 langkah%' OR detail LIKE '%verifikasi%'").all();
  const sisaBaris = dbUji.prepare('SELECT COUNT(*) AS n FROM user_2fa').get().n;
  dbUji.close();
  const auditTeks = JSON.stringify(audit);
  cek('audit 2FA tercatat tanpa rahasia/kode/cadangan',
    audit.length >= 3 && !auditTeks.includes(rahasia)
    && !auditTeks.includes(rahasia2)
    && cadangan.every(k => !auditTeks.includes(k)),
    auditTeks.slice(0, 300));
  cek('baris 2FA terhapus sesudah mati + reset', sisaBaris === 0, sisaBaris);
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
