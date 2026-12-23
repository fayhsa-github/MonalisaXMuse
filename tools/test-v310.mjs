// Uji v3.10 — AI lokal "Sempurnakan dengan AI" khusus PK
// (Fayhsa 23 Des 2026: AI lokal saja, model di lokal, buat
// PK saja, pengaturan di Admin TU). Prompt v3 terkunci,
// pemeriksa frasa terlarang menandai, hasil berdampingan
// pakai/ubah/buang, saklar Admin TU, model belum terpasang
// jujur belum-aktif, teks tidak masuk database/audit.
// Sandbox database kosong + server AI tiruan 127.0.0.1,
// tanpa Playwright. Jalankan: node tools/test-v310.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const lib = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.10 satu sumber',
  app.includes("const APP_VERSION = 'v3.10';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.10 sesudah v3.09 + aturan hidup',
  arsip.indexOf('## Definisi v3.10') > arsip.indexOf('## Definisi v3.09')
  && agents.includes('AI lokal Sempurnakan Kalimat khusus PK (v3.10'));

console.log('== Prompt terkunci + server lokal saja ==');
cek('prompt v3 frasa rawan + istilah layanan + tanpa rekomendasi',
  lib.includes('selama di lapas" menjadi "selama masa tahanan di lapas')
  && lib.includes('tidak boleh saling ditukar')
  && lib.includes('Tanpa kesimpulan hukum, penilaian risiko, atau rekomendasi')
  && lib.includes('selama di Lapas ia mengikuti pembinaan keterampilan'));
cek('llama.cpp hanya 127.0.0.1, cache RAM mati, konteks 2048, satu slot',
  lib.includes("'--host', '127.0.0.1'") && lib.includes("'--cache-ram', '0'")
  && lib.includes("'-c', '2048'") && lib.includes("'--parallel', '1'"));
cek('suhu 0,1 + mode berpikir mati + pemanasan + lepas idle',
  lib.includes('temperature: 0.1') && lib.includes('enable_thinking: false')
  && lib.includes('klien datang wajib lapor tepat waktu')
  && lib.includes('LEPAS_IDLE_MS'));
cek('model/runtime di folder model/ luar GitHub, belum terpasang jujur',
  lib.includes("'model', 'qwen3-8b-q4_k_m.gguf'")
  && lib.includes("e.kode = 'belum-aktif'")
  && readFileSync('.gitignore', 'utf8').includes('model/'));

console.log('== Pemeriksa frasa terlarang (keluaran uji samaran) ==');
const requireCjs = createRequire(import.meta.url);
const ai = requireCjs(path.join(akar, 'lib', 'ai-lokal-v310.js'));
const periksa = ai.periksaHasilAiV310;
cek('menangkap masa tahanan + mengakui keluaran buruk lama',
  periksa('klien bilang dia menyesal, selama di lapas ikut pembinaan',
    'Klien mengakui bahwa selama masa tahanan di lapas ia mengikuti pembinaan.')
    .join(' ').includes('masa tahanan'));
cek('menangkap dokumen KTP + pendampingan hilang/tertukar',
  periksa('hari ini dampingi klien wajib lapor bawa KTP',
    'Pembimbing Kemasyarakatan melakukan pembimbingan membawa dokumen KTP.')
    .length >= 2);
cek('konversi jam 4 sore/10 malam bukan angka hilang',
  periksa('kerja dari jam 4 sore sampai 10 malam',
    'Klien bekerja dari pukul 16.00 sampai 22.00.').length === 0);
cek('pola dikelola dari punya + kesanggupan dari janji tertangkap',
  periksa('warung punya pamannya, ibu janji mau ngawasin',
    'Warung yang dikelola pamannya. Ibu menyatakan kesanggupannya untuk mengawasi.')
    .length === 2);
cek('hasil bersih putaran ketiga tanpa tanda',
  periksa('klien bilang selama di lapas ikut pembinaan, anaknya 2 masih sekolah, siap wajib lapor tiap bulan',
    'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan. Anaknya yang berjumlah dua masih dalam masa sekolah dan ia menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.')
    .length === 0);
cek('WIB tambahan + hari ini hilang tertangkap',
  periksa('hari ini pk dampingi anak jam 9 pagi',
    'Pembimbing Kemasyarakatan melakukan pendampingan pada pukul 09.00 WIB.')
    .length === 2);

console.log('== Model belum terpasang jujur (proses bersih) ==');
{
  const keluar = execFileSync('node', ['-e',
    "const ai=require('./lib/ai-lokal-v310');"
    + "console.log(JSON.stringify(ai.statusAiV310()));"
    + "ai.sempurnakanAiV310('klien datang wajib lapor').catch(e=>console.log('KODE:'+e.kode));"],
    { cwd: akar, env: { ...process.env, MONALISA_AI_URL: '', MONALISA_AI_EXE: '/tidak-ada/llama-server', MONALISA_AI_MODEL: '/tidak-ada/model.gguf' }, encoding: 'utf8' });
  cek('status belum-terpasang + sempurnakan menolak belum-aktif',
    keluar.includes('"keadaan":"belum-terpasang"') && keluar.includes('KODE:belum-aktif'), keluar);
}

console.log('== Permukaan tombol khusus PK ==');
for (const id of ['mLangkahCatatan', 'pendHasil', 'ajkDeskripsi', 'mCatIsi', 'mPngHasil', 'izLapPel']) {
  cek('tombol AI di field ' + id, app.includes(`aiTombolHTML('${id}'`));
}
cek('Hasil/Penggalian ber-tombol, Rekomendasi tanpa tombol',
  app.includes("${aiTombolHTML(id, 'Hasil/Penggalian Litmas')}")
  && !app.includes("aiTombolHTML('mHasilRekomendasi'"));
cek('tombol hanya peran PK + berdampingan pakai/buang + progres jujur',
  app.includes("if (!ME || ME.peran !== 'PK') return '';")
  && app.includes('Tulisan asli Anda') && app.includes('Pakai hasil ini')
  && app.includes('Menyempurnakan, ±50 detik'));
cek('server gerbang PK saja + Admin TU pengaturan + ai_log tanpa isi',
  srv.includes("req.user.peran !== 'PK'")
  && srv.includes("'/api/admin-ai/pengaturan'")
  && srv.includes('CREATE TABLE IF NOT EXISTS ai_log')
  && srv.includes('isi teks tidak dicatat'));

// ---------- sandbox + server AI tiruan lokal ----------
const stub = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    if (req.url === '/health') { res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/v1/chat/completions') {
      const j = JSON.parse(badan || '{}');
      const isiUser = (j.messages || []).map(m => m.content).join(' ');
      const hasil = isiUser.includes('uji-tanda')
        ? 'Klien mengakui bahwa selama masa tahanan di lapas ia mengikuti pembinaan.'
        : 'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan agama serta kerja bakti dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: hasil } }] }));
      return;
    }
    res.writeHead(404); res.end();
  });
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const stubPort = stub.address().port;

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v310-'));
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
async function jalankanServer(dir) {
  const port = 36050 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v310-rahasia-sandbox',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubPort };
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
  return h;
}

console.log('== Sandbox v3.10 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login Admin TU + PK + Kepala sandbox', admin.ok && pk.ok && kepala.ok);
  const Hpk = { Cookie: pk.cookie, 'Content-Type': 'application/json' };
  const Hadmin = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  const Hkepala = { Cookie: kepala.cookie, 'Content-Type': 'application/json' };
  const teksUji = 'klien bilang selama di lapas ikut pembinaan agama dan kerja bakti, siap wajib lapor tiap bulan penandaunik310';

  const rKepala = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hkepala,
    body: JSON.stringify({ teks: teksUji, permukaan: 'Uji' }) });
  cek('Kepala ditolak server (khusus PK)', rKepala.status === 403, rKepala.status);
  const rAdminPakai = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hadmin,
    body: JSON.stringify({ teks: teksUji, permukaan: 'Uji' }) });
  cek('Admin TU pun tidak memakai fitur PK', rAdminPakai.status === 403, rAdminPakai.status);

  const rPk = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksUji, permukaan: 'Hasil/Penggalian Litmas' }) });
  const bPk = await rPk.json().catch(() => ({}));
  cek('PK menyempurnakan lewat AI lokal tiruan',
    rPk.ok && /selama di Lapas/.test(bPk.hasil || '') && Array.isArray(bPk.tanda),
    rPk.status + ' ' + JSON.stringify(bPk).slice(0, 200));

  const rTanda = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-tanda klien bilang selama di lapas ikut pembinaan', permukaan: 'Uji' }) });
  const bTanda = await rTanda.json().catch(() => ({}));
  cek('hasil berfrasa terlarang ditandai periksa lagi',
    rTanda.ok && (bTanda.tanda || []).join(' ').includes('masa tahanan'),
    JSON.stringify(bTanda.tanda));

  const rPanjang = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'a'.repeat(2001), permukaan: 'Uji' }) });
  cek('isian melewati batas ditolak jujur', rPanjang.status === 400, rPanjang.status);

  const rAdminAi = await fetch(sv.base + '/api/admin-ai', { headers: Hadmin });
  const bAdminAi = await rAdminAi.json().catch(() => ({}));
  cek('Admin TU melihat status + catatan pemakaian tanpa isi',
    rAdminAi.ok && bAdminAi.ai && bAdminAi.ai.terpasang === true
    && (bAdminAi.log || []).length >= 2
    && !JSON.stringify(bAdminAi).includes('penandaunik310'),
    JSON.stringify(bAdminAi).slice(0, 200));
  const rPkAdmin = await fetch(sv.base + '/api/admin-ai', { headers: Hpk });
  cek('PK tidak bisa membuka pengaturan Admin AI', rPkAdmin.status === 403, rPkAdmin.status);

  const rSaklar = await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ aktif: false, batas_karakter: 1500 }) });
  const bSaklar = await rSaklar.json().catch(() => ({}));
  cek('Admin TU mematikan saklar + batas tersimpan',
    rSaklar.ok && bSaklar.ai.saklar_aktif === false && bSaklar.ai.batas_karakter === 1500);
  const rMati = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksUji, permukaan: 'Uji' }) });
  const bMati = await rMati.json().catch(() => ({}));
  cek('saklar mati = PK ditolak jujur nonaktif',
    rMati.status === 409 && bMati.kode === 'nonaktif', rMati.status);
  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ aktif: true }) });

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const kolom = db.prepare("SELECT name FROM pragma_table_info('ai_log')").all().map(r => r.name);
  const auditBocor = db.prepare("SELECT COUNT(*) c FROM audit_log WHERE detail LIKE '%penandaunik310%'").get().c;
  const logIsi = db.prepare("SELECT COUNT(*) c FROM ai_log WHERE permukaan LIKE '%penandaunik310%'").get().c;
  cek('ai_log tanpa kolom isi + audit tanpa teks draft',
    !kolom.includes('teks') && !kolom.includes('hasil') && auditBocor === 0 && logIsi === 0,
    kolom.join(','));
  db.close();
} finally { await sv.berhenti(); stub.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
