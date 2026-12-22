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


console.log('== Sintaks + versi + definisi v2.58 ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.80 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v2.58 di arsip sesudah v2.57',
  arsip.indexOf('## Definisi v2.58') > arsip.indexOf('## Definisi v2.57'));
cek('aturan hidup alur otomatis v2.58',
  agents.includes('Status mengikuti alur otomatis')
  && agents.includes('konfirmasi selesai'));
cek('UI: tanpa pemilih status manual, ada Buka + Konfirmasi Selesai',
  !app.includes('ksStatus-')
  && app.includes('Buka Masukan') && app.includes('Konfirmasi Selesai')
  && app.includes('ksLampiranTanggapan-')
  && app.includes('ksTempelLampiran(event)')
  && app.includes('ksTempelLampiranTanggapan(event')
  && app.includes('clipboardData')
  && app.includes('Ctrl+V'));
cek('server: endpoint buka + konfirmasi + tolak status manual',
  srv.includes("app.post('/api/kritik-saran/admin/:id/buka'")
  && srv.includes("app.post('/api/kritik-saran/:id/konfirmasi-selesai'")
  && srv.includes('tidak dipilih manual')
  && srv.includes('function statusKritikV258'));

console.log('== Sandbox v2.58 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir, {});
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_kritik258', password: 'uji12345', nama: 'PK Kritik 258',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012258',
      jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_lain258', password: 'uji12345', nama: 'PK Lain 258',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012259',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_kritik258', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain258', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);
  cek('Admin tidak bisa kirim masukan 403',
    (await kirimMasukan(sv.base, admin.cookie,
      { kategori: 'Fitur', menu_terkait: 'Beranda',
        isi: 'Admin mencoba mengirim masukan.', anonim: '0' })).status === 403);

  const kirim = await kirimMasukan(sv.base, pk.cookie,
    { kategori: 'Kecepatan', menu_terkait: 'Litmas',
      isi: 'Daftar Litmas terasa lambat dibuka.', anonim: '0' });
  cek('masukan terkirim status Baru', kirim.ok && kirim.json.masukan.status === 'BARU',
    JSON.stringify(kirim.json));
  const id = kirim.json.masukan.id;
  cek('lencana Baru = 1',
    (await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge')).json.baru === 1);

  // Tidak bisa loncat: tanggapan sebelum dibuka, konfirmasi sebelum
  // ditanggapi, status manual, konfirmasi orang lain.
  cek('tanggapan sebelum dibuka ditolak 409',
    (await api(sv.base, admin.cookie, 'PUT', `/api/kritik-saran/admin/${id}`,
      { tanggapan: 'Langsung ditanggapi.' })).status === 409);
  cek('konfirmasi sebelum ditanggapi ditolak 409',
    (await api(sv.base, pk.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {})).status === 409);
  cek('status manual ditolak 400',
    (await api(sv.base, admin.cookie, 'PUT', `/api/kritik-saran/admin/${id}`,
      { status: 'SELESAI', tanggapan: 'x' })).status === 400);
  cek('PK tidak bisa membuka sebagai Admin 403',
    (await api(sv.base, pk.cookie, 'POST', `/api/kritik-saran/admin/${id}/buka`, {})).status === 403);

  const buka = await api(sv.base, admin.cookie, 'POST',
    `/api/kritik-saran/admin/${id}/buka`, {});
  cek('Admin membuka -> Dibaca otomatis',
    buka.ok && buka.json.berubah === true && buka.json.masukan.status === 'DIBACA'
    && !!buka.json.masukan.dibaca_pada, JSON.stringify(buka.json));
  cek('lencana turun sesudah dibuka',
    (await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge')).json.baru === 0);
  const bukaLagi = await api(sv.base, admin.cookie, 'POST',
    `/api/kritik-saran/admin/${id}/buka`, {});
  cek('buka ulang tidak berubah', bukaLagi.ok && bukaLagi.json.berubah === false);
  cek('konfirmasi sesudah Dibaca tapi belum ditanggapi tetap 409',
    (await api(sv.base, pk.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {})).status === 409);

  // Tanggapan + lampiran gambar & PDF -> Ditindaklanjuti.
  const fd = new FormData();
  fd.append('tanggapan', 'Sudah kami perbaiki, buktinya terlampir.');
  fd.append('lampiran', new Blob([PNG_1PX], { type: 'image/png' }), 'bukti.png');
  fd.append('lampiran', new Blob([Buffer.from('%PDF-1.4 uji')], { type: 'application/pdf' }), 'bukti.pdf');
  const rTang = await fetch(`${sv.base}/api/kritik-saran/admin/${id}`,
    { method: 'PUT', headers: { Cookie: admin.cookie }, body: fd });
  const jTang = await rTang.json().catch(() => ({}));
  cek('tanggapan + lampiran -> Ditindaklanjuti otomatis',
    rTang.ok && jTang.masukan.status === 'DITINDAKLANJUTI'
    && jTang.masukan.lampiran_tanggapan.length === 2
    && jTang.masukan.lampiran_tanggapan[0].label.includes('Lampiran tanggapan')
    && !JSON.stringify(jTang).includes('bukti.png'),
    JSON.stringify(jTang));
  const saya = await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/saya');
  cek('pengirim melihat tanggapan + lampiran tanggapan',
    saya.json.rows[0].status === 'DITINDAKLANJUTI'
    && saya.json.rows[0].lampiran_tanggapan.length === 2);
  const idLampTang = jTang.masukan.lampiran_tanggapan[1].id;
  const lampPk = await fetch(`${sv.base}/api/kritik-saran/lampiran/${idLampTang}`,
    { headers: { Cookie: pk.cookie } });
  const lampLain = await fetch(`${sv.base}/api/kritik-saran/lampiran/${idLampTang}`,
    { headers: { Cookie: pkLain.cookie } });
  cek('lampiran tanggapan: pengirim 200 PDF, orang lain 403',
    lampPk.status === 200
    && (lampPk.headers.get('content-type') || '').includes('pdf')
    && lampLain.status === 403);
  cek('konfirmasi oleh orang lain 403',
    (await api(sv.base, pkLain.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {})).status === 403);
  cek('konfirmasi oleh Admin 403',
    (await api(sv.base, admin.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {})).status === 403);

  const selesai = await api(sv.base, pk.cookie, 'POST',
    `/api/kritik-saran/${id}/konfirmasi-selesai`, {});
  cek('pengirim konfirmasi -> Selesai',
    selesai.ok && selesai.json.berubah === true
    && selesai.json.masukan.status === 'SELESAI'
    && !!selesai.json.masukan.selesai_pada, JSON.stringify(selesai.json));
  cek('konfirmasi ulang tidak berubah',
    (await api(sv.base, pk.cookie, 'POST', `/api/kritik-saran/${id}/konfirmasi-selesai`, {})).json.berubah === false);
  cek('tanggapan sesudah Selesai ditolak 409',
    (await api(sv.base, admin.cookie, 'PUT', `/api/kritik-saran/admin/${id}`,
      { tanggapan: 'Tambahan.' })).status === 409);
  const saring = await api(sv.base, admin.cookie, 'GET',
    '/api/kritik-saran/admin?status=SELESAI');
  cek('saring status Selesai menemukan masukan',
    saring.ok && saring.json.rows.some(r => r.id === id));
  const html = await (await fetch(sv.base + '/')).text();
  cek('sandbox login tersaji', html.includes('Masuk'));
} finally { await sv.berhenti(); }

console.log(`\nHasil v2.58: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
