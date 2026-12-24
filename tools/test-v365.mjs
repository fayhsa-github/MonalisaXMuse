// Uji v3.65 — satu llama-server bersama dua instance
// (Fayhsa 24 Des 2026 21:46 WIB memilih "Satu": AI lokal
// cukup satu proses bersama, hemat RAM ±5 GB).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v365.mjs
import { readFileSync, mkdtempSync, writeFileSync, chmodSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const lib = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.65 satu sumber',
  app.includes("const APP_VERSION = 'v3.65';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.65 sesudah v3.64 + aturan hidup',
  arsip.indexOf('## Definisi v3.65') > arsip.indexOf('## Definisi v3.64')
  && agents.includes('AI lokal bersama dua instance (v3.65'));
cek('port bawaan bersama 18081, bukan turunan port aplikasi',
  lib.includes('return 18081;')
  && !lib.includes('18081 + (app - 3001)'));
cek('adopsi server sehat tanpa spawn + pemanasan hanya pemilik',
  lib.includes('sehatAiV365(1500)')
  && lib.includes('hanya instance pemilik proses yang memanaskan'));
cek('saklar mati tidak mematikan proses bersama',
  lib.includes('proses bersama TIDAK')
  && !/bolehSiagaAi\(\)\)[^}]*kill/.test(lib));
cek('antrean per instance maks 5 existing tetap',
  lib.includes('antreanHitung >= 5'));

console.log('== Port bersama per PORT aplikasi ==');
for (const portApp of ['3001', '3002']) {
  const keluar = execFileSync('node', ['-e',
    "const m=require('./lib/ai-lokal-v310');console.log(m.portAiBersamaV365())"],
    { env: { ...process.env, PORT: portApp, MONALISA_AI_PORT: '' }, encoding: 'utf8' });
  cek('PORT ' + portApp + ' -> port AI bersama 18081', keluar.trim() === '18081', keluar);
}
const keluarEnv = execFileSync('node', ['-e',
  "const m=require('./lib/ai-lokal-v310');console.log(m.portAiBersamaV365())"],
  { env: { ...process.env, PORT: '3002', MONALISA_AI_PORT: '18265' }, encoding: 'utf8' });
cek('env MONALISA_AI_PORT memindah port bersama', keluarEnv.trim() === '18265', keluarEnv);

console.log('== Dua instance, satu proses bersama (llama tiruan) ==');
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v365-'));
const berkasHitung = path.join(dir, 'spawn.txt');
const berkasPid = path.join(dir, 'pid.txt');
writeFileSync(berkasHitung, '');
writeFileSync(path.join(dir, 'model.gguf'), 'tiruan');
// llama-server tiruan: catat tiap spawn, /health 503 1 detik
// lalu 200 (muat model), chat completions menjawab tetap.
// Kalah berebut port = keluar kode 1 seperti aslinya.
writeFileSync(path.join(dir, 'llama-tiruan.js'), `
const http = require('http'); const fs = require('fs');
fs.appendFileSync(${JSON.stringify(berkasHitung)}, 'spawn\\n');
fs.writeFileSync(${JSON.stringify(berkasPid)}, String(process.pid));
const port = parseInt(process.argv[process.argv.indexOf('--port') + 1], 10);
const mulai = Date.now();
const srv = http.createServer((req, res) => {
  if (req.url === '/health') {
    const siap = Date.now() - mulai > 1000;
    res.writeHead(siap ? 200 : 503, { 'Content-Type': 'application/json' });
    return res.end('{}');
  }
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { content: 'Klien datang wajib lapor tepat waktu.' } }] }));
  });
});
srv.on('error', () => process.exit(1));
srv.listen(port, '127.0.0.1');
`);
const exe = path.join(dir, 'llama-server');
writeFileSync(exe, '#!/bin/sh\nexec node ' + path.join(dir, 'llama-tiruan.js') + ' "$@"\n');
chmodSync(exe, 0o755);
// Skrip instance: mulai siaga sesuai saklar argv, laporkan
// status berkala ke stdout, hidup sampai dibunuh test.
writeFileSync(path.join(dir, 'instance.js'), `
const m = require(${JSON.stringify(path.join(akar, 'lib/ai-lokal-v310.js'))});
const saklar = process.argv[2] === 'nyala';
m.mulaiSiagaAiLokalV340(() => saklar);
setInterval(() => console.log('STATUS ' + JSON.stringify(m.statusAiV310())), 500);
`);
function jalankanInstance(portApp, saklar) {
  const anak = spawn('node', [path.join(dir, 'instance.js'), saklar], {
    env: { ...process.env, PORT: portApp, MONALISA_AI_PORT: '18265',
      MONALISA_AI_EXE: exe, MONALISA_AI_MODEL: path.join(dir, 'model.gguf'),
      MONALISA_AI_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  anak.statusTerakhir = null; anak.keluaran = '';
  anak.stdout.on('data', d => {
    anak.keluaran += String(d);
    for (const baris of String(d).split('\n')) {
      if (baris.startsWith('STATUS ')) {
        try { anak.statusTerakhir = JSON.parse(baris.slice(7)); } catch (e) {}
      }
    }
  });
  anak.stderr.on('data', d => { anak.keluaran += String(d); });
  return anak;
}
const hitungSpawn = () =>
  readFileSync(berkasHitung, 'utf8').split('\n').filter(Boolean).length;
async function tunggu(kond, batasMs, nama) {
  const mulai = Date.now();
  while (Date.now() - mulai < batasMs) {
    if (kond()) return true;
    await tidur(250);
  }
  console.log('  (timeout menunggu ' + nama + ')');
  return false;
}
// Instance utama saklar nyala + migrasi saklar MATI bersamaan:
// yang mati tidak spawn dan tidak mematikan yang bersama.
const instA = jalankanInstance('3001', 'nyala');
const instB = jalankanInstance('3002', 'mati');
try {
  cek('kedua instance mencapai siap/mati jujur',
    await tunggu(() => instA.statusTerakhir
      && instA.statusTerakhir.keadaan === 'siap', 30000, 'A siap'),
    instA.keluaran.slice(-300));
  await tidur(2000);
  cek('hanya SATU llama-server ter-spawn untuk dua instance',
    hitungSpawn() === 1, 'spawn=' + hitungSpawn());
  cek('instance saklar mati tidak spawn/mematikan proses bersama',
    instB.statusTerakhir && instB.statusTerakhir.pemilik_proses === false
    && hitungSpawn() === 1,
    JSON.stringify(instB.statusTerakhir));
  cek('port bersama terlaporkan sama di kedua instance',
    instA.statusTerakhir.port_bersama === 18265
    && instB.statusTerakhir.port_bersama === 18265);
  // Instance ketiga saklar nyala (pengadopsi): tidak spawn baru.
  const instC = jalankanInstance('3002', 'nyala');
  try {
    cek('pengadopsi mencapai siap tanpa spawn kedua',
      await tunggu(() => instC.statusTerakhir
        && instC.statusTerakhir.keadaan === 'siap', 30000, 'C siap')
      && hitungSpawn() === 1,
      'spawn=' + hitungSpawn() + ' ' + instC.keluaran.slice(-200));
    // Proses bersama mati: pemilik menyalakan lagi SATU.
    const pid = parseInt(readFileSync(berkasPid, 'utf8'), 10);
    process.kill(pid, 'SIGKILL');
    cek('proses bersama mati dinyalakan lagi tepat satu',
      await tunggu(() => hitungSpawn() === 2, 40000, 'respawn')
      && await tunggu(() => instA.statusTerakhir
        && instA.statusTerakhir.keadaan === 'siap', 30000, 'A siap lagi'),
      'spawn=' + hitungSpawn());
    await tidur(3000);
    cek('tidak ada spawn dobel sesudah respawn', hitungSpawn() === 2,
      'spawn=' + hitungSpawn());
  } finally { instC.kill('SIGKILL'); }
} finally {
  instA.kill('SIGKILL'); instB.kill('SIGKILL');
  try { process.kill(parseInt(readFileSync(berkasPid, 'utf8'), 10), 'SIGKILL'); } catch (e) {}
}
console.log(`\nHasil v3.65: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
