// Uji v2.58 — status Kritik & Saran alur otomatis: Baru ->
// Dibaca (Admin membuka) -> Ditindaklanjuti (tanggapan +
// lampiran terkirim) -> Selesai (pengirim konfirmasi), tidak
// bisa loncat/manual.
// Jalankan: node tools/test-v258.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const requireCjs = createRequire(import.meta.url);
const emailResend = requireCjs(path.join(akar, 'lib', 'email-resend.js'));
const API_KEY_UJI = 're_uji_231_1234567890abcd';
// PNG 1x1 sah.
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64');

// ---------- server sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v232-'));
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
let portBerikut = 32232 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambah = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v231', NODE_ENV: 'test', TZ: 'Asia/Jakarta',
    ...envTambah };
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
async function login(base, username, password) {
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
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function kirimMasukan(base, cookie, isian, lampiran = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) fd.append(k, v);
  for (const l of lampiran)
    fd.append('lampiran', new Blob([l.buf], { type: l.mime }), l.nama);
  const r = await fetch(base + '/api/kritik-saran',
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sintaks + versi + ruang chat v2.63 ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v2.62 di arsip sesudah v2.61',
  arsip.indexOf('## Definisi v2.62') > arsip.indexOf('## Definisi v2.61'));
cek('aturan hidup ruang chat v2.63', agents.includes('ruang chat'));
cek('UI ruang chat gelembung + kolom kirim + Ctrl+V',
  app.includes('function ksChatHTML') && app.includes('Ruang Chat')
  && app.includes('ksChat-') && app.includes('ksKirimChat')
  && app.includes('ksTempelLampiranTanggapan(event')
  && app.includes('Buka Riwayat Chat')
  && app.includes('riwayat chat hanya bisa dilihat')
  && srv.includes('WhatsApp saja, tanpa email')
  && app.includes('ksToggleChat') && app.includes('KS_CHAT_TERBUKA')
  && app.includes('Buka Tanggapan / Ruang Chat')
  && !app.includes('ksSimpanTanggapan'));
cek('server utas balasan + endpoint balas pengirim',
  srv.includes('kritik_saran_balasan')
  && srv.includes("app.post('/api/kritik-saran/:id/balas'")
  && srv.includes('function utasKritikV262'));

console.log('== Sandbox v2.63 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir, {});
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [u, n] of [['pk_chat262', 'PK Chat 262'], ['pk_lain262', 'PK Lain 262']])
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: u, password: 'uji12345', nama: n, peran: 'PK', seksi: 'BKD',
        nip: '199001012020012' + (u.endsWith('262') && u.includes('lain') ? '63' : '62'),
        jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_chat262', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain262', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);
  const kirim = await kirimMasukan(sv.base, pk.cookie,
    { kategori: 'Fitur', menu_terkait: 'Beranda',
      isi: 'Usulan fitur ruang chat masukan.', anonim: '1' });
  const id = kirim.json.masukan.id;
  cek('masukan anonim Baru, utas kosong',
    kirim.ok && kirim.json.masukan.status === 'BARU'
    && kirim.json.masukan.utas.length === 0);
  const balas = async (cookie, url, method, isi, lampiran) => {
    const fd = new FormData();
    fd.append(method === 'PUT' ? 'tanggapan' : 'isi', isi);
    if (lampiran) fd.append('lampiran', new Blob([PNG_1PX], { type: 'image/png' }), 'chat.png');
    const r = await fetch(sv.base + url, { method, headers: { Cookie: cookie }, body: fd });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
  cek('Admin balas sebelum buka 409',
    (await balas(admin.cookie, `/api/kritik-saran/admin/${id}`, 'PUT', 'Halo.')).status === 409);
  const buka = await api(sv.base, admin.cookie, 'POST', `/api/kritik-saran/admin/${id}/buka`, {});
  cek('buka -> Dibaca, anonim tersembunyi di utas Admin',
    buka.json.masukan.status === 'DIBACA' && buka.json.masukan.pengirim_nama === null);
  const a1 = await balas(admin.cookie, `/api/kritik-saran/admin/${id}`, 'PUT', 'Terima kasih, kami tindak lanjuti.', true);
  cek('balasan Admin 1 -> Ditindaklanjuti, utas 1 berlampiran',
    a1.status === 200 && a1.json.masukan.status === 'DITINDAKLANJUTI'
    && a1.json.masukan.utas.length === 1
    && a1.json.masukan.utas[0].dari === 'ADMIN'
    && a1.json.masukan.utas[0].lampiran.length === 1
    && !JSON.stringify(a1.json).includes('chat.png'), JSON.stringify(a1.json));
  const u1 = await balas(pk.cookie, `/api/kritik-saran/${id}/balas`, 'POST', 'Baik, ditunggu ya.', true);
  cek('balasan user -> utas 2, status tidak mundur',
    u1.status === 200 && u1.json.masukan.status === 'DITINDAKLANJUTI'
    && u1.json.masukan.utas.length === 2
    && u1.json.masukan.utas[1].dari === 'PENGIRIM'
    && u1.json.masukan.utas[1].lampiran.length === 1);
  cek('lencana Admin ada balasan belum dibaca',
    (await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge')).json.balasan_belum_dibaca === 1);
  cek('orang lain tidak bisa balas 403',
    (await balas(pkLain.cookie, `/api/kritik-saran/${id}/balas`, 'POST', 'Ikut.')).status === 403);
  cek('Admin tidak bisa balas lewat pintu pengirim 403',
    (await balas(admin.cookie, `/api/kritik-saran/${id}/balas`, 'POST', 'Halo.')).status === 403);
  const a2 = await balas(admin.cookie, `/api/kritik-saran/admin/${id}`, 'PUT', 'Sudah selesai dikerjakan.');
  cek('balasan Admin 2 -> utas 3 urut, tanggapan pertama utuh',
    a2.json.masukan.utas.length === 3
    && a2.json.masukan.utas.map(b => b.dari).join(',') === 'ADMIN,PENGIRIM,ADMIN'
    && a2.json.masukan.tanggapan === 'Terima kasih, kami tindak lanjuti.');
  const daftarAdmin = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin');
  const barisAdmin = daftarAdmin.json.rows.find(r => r.id === id);
  cek('Admin melihat utas anonim tanpa nama pengirim',
    barisAdmin.utas[1].nama === null && barisAdmin.pengirim_nama === null
    && barisAdmin.balasan_belum_dibaca === 1);
  await api(sv.base, admin.cookie, 'POST', `/api/kritik-saran/admin/${id}/buka`, {});
  cek('Admin membuka utas -> lencana balasan turun',
    (await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge')).json.balasan_belum_dibaca === 0);
  const selesai = await api(sv.base, pk.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {});
  cek('pengirim konfirmasi -> Selesai, utas utuh',
    selesai.json.masukan.status === 'SELESAI' && selesai.json.masukan.utas.length === 3);
  cek('chat terkunci sesudah Selesai: user 409 + Admin 409',
    (await balas(pk.cookie, `/api/kritik-saran/${id}/balas`, 'POST', 'Lagi.')).status === 409
    && (await balas(admin.cookie, `/api/kritik-saran/admin/${id}`, 'PUT', 'Lagi.')).status === 409);
  const html = await (await fetch(sv.base + '/')).text();
  cek('sandbox login tersaji', html.includes('Masuk'));
} finally { await sv.berhenti(); }
console.log(`\nHasil v2.63: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
