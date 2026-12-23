// v3.38 — Sempurnakan Kalimat AI lokal tidak 502 lagi
// (Fayhsa 24 Des 2026 02:19 WIB). Mock server model lokal,
// sandbox tanpa Playwright, tanpa data asli.
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';

const app = fs.readFileSync('public/app.js', 'utf8');
const srv = fs.readFileSync('server.js', 'utf8');
const lib = fs.readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = fs.readFileSync('AGENTS.md', 'utf8');
const arsip = fs.readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => {
  if (ok) { lulus++; console.log('  ok  ' + nama); }
  else { gagal++; console.log('  GAGAL ' + nama); }
};

console.log('== Versi + definisi ==');
cek('APP_VERSION v3.38', app.includes("const APP_VERSION = 'v3.43';"));
cek('AGENTS + arsip memuat v3.38',
  agents.includes('v3.38') && arsip.includes('## Definisi v3.38'));

console.log('== Batas waktu tidak membatalkan hasil hampir jadi ==');
cek('batas model lokal 150 detik di server',
  srv.includes('{ batasMs: 150000, signal: pengendaliBatal.signal }'));
cek('browser menunggu 6 menit',
  app.includes('timeoutMs: 360000,'));
cek('Mona tetap batas pendek 45 detik (hanya model hangat)',
  srv.includes('{ batasMs: 45000, signal: pengendaliBatal.signal }'));

console.log('== Model nyala sendiri + dipanaskan ==');
cek('status fitur memanaskan model lokal pilihan Admin',
  srv.includes("k.penyedia === 'lokal') aiLokalV310.panaskanAiLokalV330()"));
cek('siaga dipanaskan saat server start (v3.40)',
  srv.includes('mulaiSiagaAiLokalV340(')
  && srv.includes('konfigurasiAiV310().saklarAktif'));
cek('proses belum sehat ditunggu + spawn ulang sekali',
  lib.includes('let sudahJalan = false;')
  && lib.includes('for (let percobaan = 0; percobaan < 2'));
cek('stderr spawn dicatat log, bukan ditelan',
  lib.includes("stdio: ['ignore', 'ignore', 'pipe']")
  && lib.includes("console.log('AI lokal:',"));
cek('port AI mengikuti port aplikasi (dua instance tidak berebut)',
  lib.includes('18081 + (app - 3001)'));
cek('antrean berbatas 5 + kode antrean-penuh',
  lib.includes('antreanHitung >= 5')
  && lib.includes("'antrean-penuh'"));
cek('sambungan putus dicoba ulang sekali',
  lib.includes('coba ulang SEKALI'));

console.log('== Error jujur, bukan 502, pilihan lokal dihormati ==');
cek('pesan model sedang disiapkan bahasa pengguna',
  srv.includes('Model AI lokal sedang disiapkan di komputer server'));
cek('gagal lokal status 503 berkode, bukan 502',
  srv.includes('return res.status(503).json({ error: pesanLokal'));
cek('tidak ada alih diam-diam lokal ke Google di jalur sempurnakan',
  srv.includes("k.penyedia === 'google'\n      ? await aiGoogleV312.sempurnakanGoogleV312")
  && srv.includes(': await aiLokalV310.sempurnakanAiV310'));

// ---------- Mock model lokal: retry + antrean ----------
let panggilan = 0;
let modeGagalSekali = true;
const mock = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200); return res.end('{}'); }
  if (req.url === '/v1/chat/completions') {
    panggilan++;
    let badan = '';
    req.on('data', c => { badan += c; });
    req.on('end', () => {
      const pemanasan = badan.includes('wajib lapor tepat waktu');
      if (!pemanasan && modeGagalSekali) {
        modeGagalSekali = false;
        res.writeHead(503, { 'Content-Type': 'application/json' });
        return res.end('{"error":"loading"}');
      }
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: 'Klien datang dan melaksanakan wajib lapor tepat waktu.' } }] }));
      }, pemanasan ? 0 : 250);
    });
    return;
  }
  res.writeHead(404); res.end();
});
await new Promise(r => mock.listen(0, '127.0.0.1', r));
process.env.MONALISA_AI_URL = 'http://127.0.0.1:' + mock.address().port;
const require2 = createRequire(import.meta.url);
const ai = require2('../lib/ai-lokal-v310.js');

const hasil = await ai.sempurnakanAiV310('klien cerita pengen buka usaha tambal ban', { batasMs: 10000 });
cek('gagal 503 model dimuat dicoba ulang lalu berhasil',
  hasil.hasil.includes('wajib lapor') && panggilan >= 3);

// Antrean penuh: 5 berjalan/tertahan, ke-6 ditolak jujur.
modeGagalSekali = false;
const lima = Array.from({ length: 5 }, () =>
  ai.sempurnakanAiV310('klien datang wajib lapor tepat waktu', { batasMs: 10000 }).catch(e => e));
let kodeKeenam = null;
try {
  await ai.sempurnakanAiV310('klien datang wajib lapor tepat waktu', { batasMs: 10000 });
} catch (e) { kodeKeenam = e.kode; }
cek('antrean ke-6 ditolak antrean-penuh', kodeKeenam === 'antrean-penuh');
await Promise.all(lima);
mock.close();

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
