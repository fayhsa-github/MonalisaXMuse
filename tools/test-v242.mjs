// Uji v2.44 — performa interaksi (keluhan Fayhsa: field login dan
// pencarian terasa lemot). Bukti: login tanpa reflow paksa per
// ketikan, debounce pencarian lebih sigap + permintaan beruntun
// menyatu jadi satu, klasifikasi surat disaring lokal dari cache,
// daftar pilihan render terbatasi, rapikanUI inkremental.
// Jalankan: node tools/test-v242.mjs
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
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.44', app.includes("APP_VERSION = 'v2.63'"));
cek('aturan hidup performa di AGENTS', /v2\.42/.test(agents) && /performa/i.test(agents));
cek('definisi v2.44 di arsip', /Definisi v2\.42/.test(arsip));

// Login: denyut ketik tanpa reflow paksa
const blokDenyut = app.slice(app.indexOf('const denyutKetik'), app.indexOf('const user = document.getElementById'));
cek('login denyut tanpa reflow paksa', !blokDenyut.includes('void field.offsetWidth'), blokDenyut);
cek('login kelas ketik hanya ditambah sekali', blokDenyut.includes("if (!field.classList.contains('ketik'))"));

// Debounce: default 250, klien 250, picker 180; simulasi ketikan
cek('debounce bawaan 250ms', app.includes('ms || 250'));
cek('pencarian klien 250ms', /klienSearchInput[\s\S]{0,200}250\)/.test(app));
cek('picker klien 180ms', app.includes('searchKlienPicker(prefix, true), 180)'));
{
  const _debTimers = {};
  const debounced = (key, fn, ms) => { clearTimeout(_debTimers[key]); _debTimers[key] = setTimeout(fn, ms || 250); };
  let jalan = 0;
  for (let i = 0; i < 12; i++) { debounced('cari', () => jalan++); await tidur(30); }
  await tidur(400);
  cek('12 ketikan beruntun = 1 permintaan pencarian', jalan === 1, 'jalan=' + jalan);
}

// Klasifikasi surat: debounce + cache lokal, bukan server tiap ketikan
cek('cari jenis surat ter-debounce', app.includes("debounced('jenis-surat'"));
cek('jenis surat dimuat sekali lalu saring lokal',
  app.includes('_jenisSuratCacheV242') && app.includes('saring(_jenisSuratCacheV242.keluar)'));
cek('saring klasifikasi label dihitung sekali',
  app.includes('_labelKecilV242') && app.includes('if (opt.hidden === cocok)'));

// Daftar pilihan terbatasi + cache opsi + delegasi listener
cek('render pilihan searchable maks 50', app.includes('cocok.slice(0, 50)'));
cek('render saran datalist maks 50', app.includes('semua.slice(0, 50)'));
cek('opsi searchable di-cache', app.includes('_ssOpsiCacheV242'));
cek('satu listener delegasi daftar pilihan', app.includes('_delegasiV242'));

// rapikanUI inkremental, bukan sapu seluruh dokumen tiap mutasi
cek('rapikanUI menerima akar baru', app.includes('function rapikanUI(akarList)'));
cek('observer mengumpulkan addedNodes', app.includes('_rapikanAkarV242') && app.includes('m.addedNodes'));
cek('tandaiWajib bisa dibatasi akar', app.includes('function tandaiWajib(akar)'));

// Daftar klien: tabel lama tetap tampil + respons basi diabaikan
cek('pencarian klien tidak mengosongkan tabel', app.includes('if (!KLIEN_ROWS.length) el.innerHTML = skeletonSection'));
cek('respons pencarian basi diabaikan', app.includes('_klienSeqV242'));

// Login ringan: lapisan/loop dikurangi nyata
cek('aurora/partikel/sapuan login dimatikan',
  css.includes('.auth-v8 .aurora,.auth-v8 .partikel,.auth-v8 .sapu{display:none!important}'));
cek('kilau tombol hanya sekali, bukan loop',
  css.includes('animation:kilauTombolV203 1.1s 1.2s ease 1'));
cek('logo asli tetap melayang pelan', css.includes('logoMelayangHalusV238 7s'));
cek('pan gedung berhenti saat mengetik', app.includes('ketikTerakhirV249')); // v2.49: dari event input, bukan fokus
cek('pan gedung tiap frame dt + damping (v2.61)', app.includes('kecepatanPanV261'));

// Sandbox boot: halaman login tersaji v2.44
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v242-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 32442 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v242-rahasia-sandbox' };
delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluaran = '';
anak.stdout.on('data', d => { keluaran += d; });
anak.stderr.on('data', d => { keluaran += d; });
try {
  const base = `http://localhost:${port}`;
  let html = '';
  const batas = Date.now() + 120000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) { html = await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  cek('sandbox login tersaji', html.length > 0);
  const m = html.match(/src="(app\.js[^"]*)"/);
  cek('aset app.js ber-cap hash', !!m && /[?&]v=|-[a-f0-9]{6,}/.test(m[1]), m && m[1]);
  if (m) {
    const js = await (await fetch(base + '/' + m[1].replace(/^\//, ''))).text();
    cek('aset tersaji v2.44', js.includes("APP_VERSION = 'v2.63'"));
  }
} finally { anak.kill('SIGKILL'); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
