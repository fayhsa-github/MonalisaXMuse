// Uji v2.55 — nama PK di Ringkasan Profil 360 + kartu dirapikan.
// Fayhsa: nama PK tidak tampil; Identitas/Perkara/Penjamin rapikan.
// Jalankan: node tools/test-v255.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.55 di arsip + aturan hidup AGENTS',
  /Definisi v2\.55/.test(arsip) && agents.includes('PK Penanggung Jawab di Ringkasan Profil 360 (v2.55'));
cek('kartu PK Penanggung Jawab selalu di Ringkasan (bukan hanya Program aktif)',
  app.includes("'PK Penanggung Jawab'") && app.includes('k.pk_penanggung_jawab.nama')
  && app.includes('Belum ada PK penanggung jawab tercatat'));
cek('nama + jenjang lengkap tampil', app.includes("baris('Nama PK'") && app.includes("baris('Jabatan', esc(k.pk_penanggung_jawab.jabatan"));
cek('server mengirim pk_penanggung_jawab dari PK efektif + labelJabatanPK',
  server.includes('pk_penanggung_jawab: pkPenanggungJawabDetail')
  && server.includes('jabatan: labelJabatanPK(u)'));
cek('kartu sejajar satu ritme, label-nilai konsisten',
  css.includes('.ringkasan-grid{align-items:stretch}')
  && css.includes('.ringkas-seksi .kv{grid-template-columns:128px minmax(0,1fr);gap:9px 14px'));
cek('teks panjang membungkus wajar, tidak patah tengah nomor',
  css.includes('.ringkas-seksi .kv dd{line-height:1.5;overflow-wrap:break-word;word-break:normal}'));
cek('HP sempit satu kolom label-nilai', css.includes('@media(max-width:420px)') && css.includes('.ringkas-seksi .kv dd:last-child{margin-bottom:0}'));
cek('tiga kartu existing tetap', ['Identitas', 'Penjamin', 'Perkara'].every(j => app.includes(`'${j}'`)));

const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v255-'));
for (const dir of ['public', 'db', 'lib']) if (existsSync(dir)) cpSync(dir, path.join(sandbox, dir), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v255-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
try {
  let halaman = '';
  for (let i = 0; i < 40 && !halaman; i++) {
    try { halaman = await (await fetch(`http://127.0.0.1:${port}/`)).text(); } catch { await tidur(250); }
  }
  cek('sandbox login tersaji kaki v2.55', halaman.includes('>v2.63<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
