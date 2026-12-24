// Uji v3.70 — Mona natural (Fayhsa 25 Des 2026 02:14 WIB:
// sapaan baku tidak natural + contoh "pknya siapa?" tidak
// perlu untuk PK). Sandbox + stub AI lokal, tanpa Playwright.
// Jalankan: node tools/test-v370.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js',
  'lib/obrolan-mona-v370.js', 'lib/ai-lokal-v310.js',
  'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.70 satu sumber',
  app.includes("const APP_VERSION = 'v3.70';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.70 sesudah v3.69 + aturan hidup',
  arsip.indexOf('## Definisi v3.70') > arsip.indexOf('## Definisi v3.69')
  && agents.includes('Mona natural (v3.70'));
cek('template baku lama hilang dari server',
  !srv.includes('obrolan kita sebelumnya masih')
  && !srv.includes('Untuk yang itu saya tidak berani'));
{
  const css = readFileSync('public/style.css', 'utf8');
  cek('tabel Mona dua kolom web: kiri/kanan header+sel',
    app.includes("tabel.kolom.length === 2 ? ' mona-tabel-dua'")
    && css.includes('.mona-tabel-dua th:last-child,.mona-tabel-dua td:last-child{text-align:right}')
    && css.includes('.mona-tabel-dua th:first-child,.mona-tabel-dua td:first-child{text-align:left}'));
}
cek('sapaan awal web natural contoh peran',
  app.includes('Aku Mona, teman kerjamu di sini')
  && app.includes("ME.peran === 'PK'"));

console.log('== Unit lib obrolan ==');
{
  const require = createRequire(import.meta.url);
  const lib = require(path.join(akar, 'lib/obrolan-mona-v370.js'));
  const mona = require(path.join(akar, 'lib/chatbot-mona-v319.js'));
  const pk = lib.cadanganObrolanV370('sapaan',
    { sapaan: 'Bapak', peran: 'PK', adaRiwayat: true, indeks: 0 });
  cek('cadangan sapaan PK: natural, tanpa pknya siapa/internal',
    !/pknya siapa/i.test(pk) && !/perangkat|aku ingat/i.test(pk)
    && /deadline|wajib lapor|berakhir/i.test(pk), pk);
  const pejabat = lib.cadanganObrolanV370('sapaan',
    { sapaan: 'Ibu', peran: 'KASI', adaRiwayat: true, indeks: 0 });
  cek('cadangan sapaan pejabat boleh pknya siapa',
    /pknya siapa/i.test(pejabat), pejabat);
  cek('cadangan bervariasi',
    lib.cadanganObrolanV370('sapaan', { sapaan: 'Bapak', peran: 'PK', indeks: 0 })
    !== lib.cadanganObrolanV370('sapaan', { sapaan: 'Bapak', peran: 'PK', indeks: 1 }));
  cek('jawabanSapaan lama jadi cadangan natural peran',
    !/pknya siapa/i.test(mona.jawabanSapaanMonaV340('halo mona', true,
      { sapaan: 'Bapak', peran: 'PK', indeks: 2 })));
  cek('balasan natural sah diterima',
    lib.periksaObrolanV370(
      'Halo juga, Bapak! Senang ketemu lagi. Mau aku bantu cek apa hari ini?',
      { sapaan: 'Bapak', peran: 'PK' }) !== null);
  cek('mekanisme internal ditolak',
    lib.periksaObrolanV370(
      'Halo, obrolan kita sebelumnya masih aku ingat di perangkat ini ya.',
      { sapaan: 'Bapak', peran: 'PK' }) === null);
  cek('contoh pknya siapa untuk PK ditolak, pejabat boleh',
    lib.periksaObrolanV370('Halo! Coba tanya "pknya siapa?" ya.',
      { sapaan: 'Bapak', peran: 'PK' }) === null
    && lib.periksaObrolanV370('Halo! Coba tanya "pknya siapa?" ya.',
      { sapaan: 'Ibu', peran: 'KASI' }) !== null);
  cek('angka/nama karangan ditolak',
    lib.periksaObrolanV370('Halo, ada 12 klien Zulkifli buat kamu.',
      { sapaan: 'Bapak', peran: 'PK' }) === null);
  const pesan = lib.bangunPesanObrolanV370({ jenis: 'sapaan',
    pesan: 'halo mona', sapaan: 'Bapak', peran: 'PK' });
  const semua = pesan.map(p => p.content).join('\n');
  cek('prompt terkunci: contoh PK, larang internal/data',
    semua.includes('deadline Litmas terdekatku kapan?')
    && !semua.includes('pknya siapa?')
    && semua.includes('Dilarang menyebut mekanisme internal'));
  cek('cadangan ber-emot hangat + semangat, pemeriksa tolak genit',
    /😊|🙏|✨|🌿/.test(pk)
    && lib.periksaObrolanV370('Halo sayang 😘 semangat ya',
      { sapaan: 'Bapak', peran: 'PK' }) === null);
  const panduan = lib.terapkanPembukaPanduanV370(
    'Baik, Bapak/Ibu. Registrasi hanya lewat Wizard Registrasi ya.',
    { sapaan: 'Bapak', indeks: 1 });
  cek('pembuka panduan natural, isi tetap',
    !panduan.startsWith('Baik, Bapak/Ibu.')
    && panduan.includes('Registrasi hanya lewat Wizard Registrasi'),
    panduan);
}

// Stub AI lokal: obrolan natural bervariasi menurut seed;
// penanda karangan mengembalikan mekanisme internal +
// contoh salah peran (harus ditolak jadi cadangan).
let panggilanObrolan = [];
const stubLokal = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"status":"ok"}'); return;
  }
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    let isi = {};
    try { isi = JSON.parse(badan); } catch (e) { /* abaikan */ }
    const semua = (isi.messages || []).map(m => m.content).join('\n');
    const terakhir = (isi.messages || []).slice(-1)[0]?.content || '';
    let hasil = 'Baik, terima kasih sudah bertanya ya.';
    if (semua.includes('ngobrol ringan')) {
      panggilanObrolan.push({ suhu: isi.temperature,
        maks: isi.max_tokens, seed: isi.seed });
      if (terakhir.includes('uji-karang370')) {
        hasil = 'Halo, obrolan kita sebelumnya masih aku ingat di perangkat ini. Coba tanya "pknya siapa?" ya.';
      } else if (/tidur|malem/i.test(terakhir)) {
        hasil = 'Iya ya, sudah malam — selamat istirahat ya 🌙 Besok kita lanjut lagi dengan semangat baru.';
      } else if (/semangat/i.test(terakhir)) {
        hasil = 'Makasih ya! Semangat juga buat kamu 😊 Kita gas pelan-pelan tapi pasti.';
      } else if (/makasih|pinter/i.test(terakhir)) {
        hasil = 'Hehe, makasih banyak ya! Senang bisa bantu kamu 🙏 Ada lagi yang mau dicek?';
      } else if (/cuaca/i.test(terakhir)) {
        hasil = 'Wah, soal cuaca aku nggak bisa lihat langsung dari sini. Semoga harimu nyaman ya — kalau mau cek wajib lapor, tinggal bilang aja.';
      } else {
        const variasi = [
          'Halo juga! Senang ketemu lagi 😊 Semangat ya hari ini! Mau aku bantu cek apa? Coba tanya "deadline Litmas terdekatku kapan?" ya.',
          'Hai! Aku di sini, siap bantu ✨ Semangat ya! Mau cek wajib lapor minggu ini atau klien yang berakhir tahun depan?',
          'Halo! Apa kabar? 😊 Semoga lancar harinya, semangat terus ya. Sebut aja yang mau kamu periksa, langsung aku bantu.',
        ];
        hasil = variasi[Math.abs(Number(isi.seed) || 0) % variasi.length];
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { content: hasil } }] }));
  });
});
await new Promise(r => stubLokal.listen(0, '127.0.0.1', r));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v370-'));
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
  const port = 39370 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v370-rahasia-panjang',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubLokal.address().port };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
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
async function panggil(base, jalur, { metode = 'GET', token, body, cookie } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}

console.log('== Sandbox: sapaan/obrolan web + mobile ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123' } });
  if (x.body.user && x.body.user.must_change_password) {
    await panggil(sv.base, '/api/change-password', { metode: 'POST',
      cookie: x.cookie,
      body: { lama: 'pk123', baru: 'pk123X1' } });
    x = await panggil(sv.base, '/api/login', { metode: 'POST',
      body: { username: 'pk_contoh', password: 'pk123X1' } });
  }
  const cookie = x.cookie;
  cek('login web PK', !!cookie, x.status);
  // Tunggu model stub hangat: sapaan benar-benar dari AI
  // lokal (stub), bukan cadangan server.
  let sapaan = null;
  for (let i = 0; i < 90 && !sapaan; i++) {
    x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
      cookie, body: { pesan: 'halo mona',
        riwayat: [{ dari: 'saya', teks: 'siapa yang wajib lapor minggu ini?' },
          { dari: 'mona', teks: 'Baik, ini daftarnya.' }] } });
    if (/Senang ketemu lagi|Aku di sini, siap bantu|Apa kabar|Hai lagi|balik lagi nih|Santai aja/
        .test(x.body.jawaban || '')) sapaan = x.body;
    else await tidur(500);
  }
  cek('sapaan PK natural ber-emot, tanpa pknya siapa/internal (AI/cadangan)',
    !!sapaan && /😊|🙏|✨|🌿/.test(sapaan.jawaban)
    && !/pknya siapa/i.test(sapaan.jawaban)
    && !/perangkat|aku ingat|Bapak\/Ibu/i.test(sapaan.jawaban),
    JSON.stringify(x.body));
  cek('panggilan model obrolan bila hangat: suhu bervariasi + token sedikit',
    panggilanObrolan.every(p => p.suhu > 0.5 && p.maks <= 200),
    JSON.stringify(panggilanObrolan.slice(-2)));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'makasih mona, kamu pinter deh' } });
  cek('sanjungan natural ber-emot (AI/cadangan)',
    /makasih/i.test(x.body.jawaban || '')
    && /😊|🙏|✨|🌿/.test(x.body.jawaban || ''), JSON.stringify(x.body));
  const xSemangat = await panggil(sv.base, '/api/chatbot-mona',
    { metode: 'POST', cookie, body: { pesan: 'Semangat mona' } });
  const xPamitan = await panggil(sv.base, '/api/chatbot-mona',
    { metode: 'POST', cookie,
      body: { pesan: 'Gak ah dah malem tidur aja' } });
  cek('semangat vs pamitan malam: balasan beda nyambung pesan',
    /semangat/i.test(xSemangat.body.jawaban || '')
    && /istirahat|tidur/i.test(xPamitan.body.jawaban || '')
    && xSemangat.body.jawaban !== xPamitan.body.jawaban,
    JSON.stringify([xSemangat.body, xPamitan.body]).slice(0, 400));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'cuaca besok gimana?' } });
  cek('pengalihan luar natural, arahkan balik',
    /cuaca/i.test(x.body.jawaban || '')
    && /wajib lapor|cek/i.test(x.body.jawaban || ''),
    JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'halo mona uji-karang370' } });
  cek('balasan karangan/internal ditolak, cadangan natural tampil',
    !!x.body.jawaban && !/perangkat|aku ingat/i.test(x.body.jawaban)
    && !/pknya siapa/i.test(x.body.jawaban), JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'cara registrasi klien gimana?' } });
  cek('panduan isi terkunci, pembuka natural',
    /Wizard Registrasi/.test(x.body.jawaban || '')
    && !/^Baik,/.test(x.body.jawaban || ''), JSON.stringify(x.body));

  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'siapa yang wajib lapor minggu ini?' } });
  cek('jawaban data emot+semangat di penutup, isi tabel tanpa emot',
    /semangat/i.test(x.body.jawaban || '')
    && /💪|✨|😊|🌿/.test(x.body.jawaban || '')
    && !(x.body.tabel && JSON.stringify(x.body.tabel.baris)
      .match(/[\u{1F300}-\u{1FAFF}]/u)),
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123X1',
      perangkat_nama: 'HP Uji', platform: 'android' } });
  const token = x.body.akses_token;
  cek('login mobile PK', !!token, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST',
    token, body: { pertanyaan: 'halo mona',
      riwayat: [{ peran: 'pengguna',
        teks: 'siapa yang wajib lapor minggu ini?' }] } });
  cek('sapaan mobile PK natural tanpa pknya siapa',
    !!x.body.jawaban && !/pknya siapa/i.test(x.body.jawaban)
    && !/perangkat|aku ingat/i.test(x.body.jawaban),
    JSON.stringify(x.body));
} finally {
  await sv.berhenti();
  stubLokal.close();
}
console.log(`\nHasil v3.70: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
