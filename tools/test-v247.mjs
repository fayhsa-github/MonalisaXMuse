// Uji v2.47 — login Username atau NIP, tidak dikunci nomor.
// Fayhsa: "Login jangan dikunci pake nomor aja dong kan bisa aja
// admin yang mau logon".
// Jalankan: node tools/test-v247.mjs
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
const html = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.48', app.includes("const APP_VERSION = 'v2.56';"));
cek('definisi v2.47 di arsip + aturan hidup AGENTS',
  /Definisi v2\.47/.test(arsip) && agents.includes('Login Username atau NIP'));
cek('label field Username / NIP', html.includes('<label for="lgUser">Username / NIP'));
cek('placeholder Username atau NIP', html.includes('placeholder="Masukkan Username atau NIP"'));
cek('tanpa keyboard angka di field login',
  !/id="lgUser"[^>]*inputmode="numeric"/.test(html));
cek('subjudul + catatan tidak memaksa nomor',
  html.includes('Masuk menggunakan Username / NIP dan Password')
  && html.includes('Login bisa memakai Username atau NIP')
  && !html.includes('Login memakai NIP'));
cek('pesan kesalahan Username/NIP',
  server.includes("error: 'Username/NIP atau password salah, atau akun nonaktif'"));
cek('server cari NIP lalu Username, password wajib',
  server.includes("WHERE nip=?") && server.includes("WHERE username=?")
  && server.includes('bcrypt.compareSync'));

// Sandbox: Admin username, PK username + NIP.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v247-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v247-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
const dasar = `http://127.0.0.1:${port}`;
async function login(identitas, password) {
  const r = await fetch(dasar + '/api/login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ nip: identitas, username: identitas, password }),
  });
  return { status: r.status, body: await r.json().catch(() => ({})), cookie: r.headers.get('set-cookie') || '' };
}
try {
  let halaman = '';
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(dasar + '/');
      if (r.ok) { halaman = await r.text(); break; }
    } catch (e) { /* belum siap */ }
    await tidur(200);
  }
  cek('sandbox login tersaji label Username / NIP + kaki v2.48',
    halaman.includes('Username / NIP') && halaman.includes('>v2.56<'), log.slice(-400));
  const admin = await login('admin', 'admin123');
  cek('Admin TU login pakai Username (tanpa NIP)',
    admin.status === 200 && admin.body.user && admin.body.user.peran === 'ADMIN_TU',
    JSON.stringify(admin.body));
  await fetch(dasar + '/api/change-password', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: admin.cookie },
    body: JSON.stringify({ lama: 'admin123', baru: 'adminbaru123' }),
  });
  const buat = await fetch(dasar + '/api/users', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: admin.cookie },
    body: JSON.stringify({
      username: 'pk_uji247', password: 'pkuji123', nama: 'PK Uji 247',
      peran: 'PK', nip: '199001012015011001',
    }),
  });
  cek('buat PK ber-NIP untuk uji', buat.ok, await buat.clone().text().catch(() => ''));
  const pkUser = await login('pk_uji247', 'pkuji123');
  cek('PK login pakai Username', pkUser.status === 200 && !!pkUser.body.user,
    JSON.stringify(pkUser.body));
  const pkNip = await login('199001012015011001', 'pkuji123');
  cek('PK login pakai NIP', pkNip.status === 200 && !!pkNip.body.user,
    JSON.stringify(pkNip.body));
  const salah = await login('admin', 'salah123');
  cek('password salah tetap ditolak + pesan Username/NIP',
    salah.status === 401 && String(salah.body.error || '').includes('Username/NIP'),
    JSON.stringify(salah.body));
} finally {
  proc.kill('SIGTERM');
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
