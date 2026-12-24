// Uji v3.61 — landing model desain siapkerjabapas.id,
// objek pelayanan publik saja, tanpa nama Siap Kerja
// (Fayhsa 24 Des 2026 16:54-16:58 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v361.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { request } from 'node:http';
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
const landing = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/landing-v361.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.61 satu sumber',
  app.includes("const APP_VERSION = 'v3.61';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.61 sesudah v3.60 + aturan hidup',
  arsip.indexOf('## Definisi v3.61') > arsip.indexOf('## Definisi v3.60')
  && agents.includes('objek\n  pelayanan publik saja (v3.61'));
cek('server: seed objek + foto pelatihan + endpoint CMS objek',
  srv.includes('function seedObjekLandingV361()')
  && srv.includes('function seedFotoPelatihanLandingV361()')
  && srv.includes("landing_seed_v361")
  && srv.includes("path.join(folderFotoLandingV348(), 'seed-v361')")
  && srv.includes("app.put('/api/admin-landing/objek'")
  && srv.includes('objek: landingV361.objekPublikV361'));

console.log('== Unit objek + seed pelatihan ==');
const requireCjs = createRequire(import.meta.url);
const lib = requireCjs(path.join(akar, 'lib', 'landing-v361.js'));
cek('seed keberhasilan 583 bekerja + 100 wirausaha, mitra kosong jujur',
  lib.SEED_OBJEK_V361.keberhasilan.bekerja === 583
  && lib.SEED_OBJEK_V361.keberhasilan.wirausaha === 100
  && lib.SEED_OBJEK_V361.mitra.length === 0
  && lib.SEED_OBJEK_V361.pengumuman.aktif === 1);
cek('sektor agregat 42 baris terurut, terbanyak Buruh Harian Lepas 209',
  lib.SEED_OBJEK_V361.sektor.length === 42
  && lib.SEED_OBJEK_V361.sektor[0].nama === 'Buruh Harian Lepas'
  && lib.SEED_OBJEK_V361.sektor[0].jumlah === 209
  && lib.SEED_OBJEK_V361.sektor.every((x, i, a) =>
    i === 0 || a[i - 1].jumlah >= x.jumlah));
cek('11 pelatihan seed berfoto unik, judul/tanggal/isi wajar',
  lib.SEED_PELATIHAN_V361.length === 11
  && new Set(lib.SEED_PELATIHAN_V361.map(x => x.judul)).size === 11
  && new Set(lib.SEED_PELATIHAN_V361.map(x => x.berkas)).size === 11
  && lib.SEED_PELATIHAN_V361.every(x =>
    x.judul.length <= 180 && /^\d{4}-\d{2}-\d{2}$/.test(x.tanggal)
    && x.isi.includes('Penyelenggara:') && x.berkas.endsWith('.jpg')));
const vOk = lib.validasiObjekLandingV361(lib.SEED_OBJEK_V361);
cek('validasi seed objek lulus + bentuk publik agregat saja',
  vOk.ok
  && lib.objekPublikV361(lib.SEED_OBJEK_V361).keberhasilan.bekerja === 583
  && lib.objekPublikV361(lib.SEED_OBJEK_V361).sektor.length === 42
  && lib.objekPublikV361(lib.SEED_OBJEK_V361).mitra.length === 0);
cek('validasi menolak angka/tautan tidak sah, publik menghormati mati',
  !lib.validasiObjekLandingV361({ keberhasilan: { bekerja: -1, wirausaha: 0 } }).ok
  && !lib.validasiObjekLandingV361({ pengumuman: { tautan: 'javascript:alert(1)' } }).ok
  && !lib.validasiObjekLandingV361({ mitra: [{ nama: 'X', tautan: 'data:text/html,x' }] }).ok
  && lib.objekPublikV361({ pengumuman: { aktif: 0, judul: 'X' },
    keberhasilan: { tampil: 0, bekerja: 1, wirausaha: 2 },
    sektor: [{ nama: 'A', jumlah: 3 }], mitra: [] }).pengumuman === null
  && lib.objekPublikV361({ keberhasilan: { tampil: 0, bekerja: 1, wirausaha: 2 },
    sektor: [{ nama: 'A', jumlah: 3 }] }).sektor.length === 0);
cek('tanpa nama klien/NIP/Siap Kerja di lib seed',
  !/siap\s*kerja/i.test(JSON.stringify(lib.SEED_OBJEK_V361)
    + JSON.stringify(lib.SEED_PELATIHAN_V361))
  && !/\bnip\b/i.test(JSON.stringify(lib.SEED_PELATIHAN_V361)));

console.log('== Struktur landing model pelayanan publik ==');
const urutanMenu = ['>Beranda<', '>Profil<', '>Unit Kerja<', '>Layanan<',
  '>Pelatihan &amp; Kegiatan<', '>Mitra<', '>Statistik<',
  '>Hubungi Kami<', '>Login Petugas<'];
cek('menu Beranda..Hubungi Kami + Login Petugas ujung berurutan',
  urutanMenu.every((m, i) => landing.indexOf(m) >= 0
    && (i === 0 || landing.indexOf(m) > landing.indexOf(urutanMenu[i - 1]))));
cek('bagian pengumuman/unit kerja/pelatihan/mitra/statistik ada berurutan',
  ['id="pengumuman"', 'id="profil"', 'id="pejabat"', 'id="layanan"',
   'id="pelatihan"', 'id="mitra"', 'id="statistik"', 'id="hubungi"']
    .every((m, i, a) => landing.indexOf(m) >= 0
      && (i === 0 || landing.indexOf(m) > landing.indexOf(a[i - 1])))
  && landing.includes('Unit Kerja &amp; Pejabat')
  && landing.includes('Pelatihan &amp; Kegiatan'));
cek('pengumuman menonjol + mitra kosong jujur + sektor batang gradasi',
  landing.includes('class="pengumuman-elbar reveal"')
  && landing.includes('lencana-pengumuman')
  && landing.includes('Daftar mitra pelayanan publik sedang diperbarui')
  && landing.includes('Sektor pekerjaan klien')
  && landing.includes('.isi-sektor{height:100%')
  && landing.includes('linear-gradient(90deg,var(--elbar-navy),')
  && landing.includes("angkaBerjalan(angka, pasang[0])"));
cek('responsive objek baru HP/tablet + reduced-motion + tombol emas navy',
  landing.includes('@media(max-width:1120px)')
  && landing.includes('.grid-mitra{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && landing.includes('.grid-mitra,.grid-keberhasilan{grid-template-columns:minmax(0,1fr)}')
  && landing.includes('@media(prefers-reduced-motion:reduce)')
  && landing.includes('color:var(--elbar-navy-deep)}'));
cek('bersih Monalisa/Siap Kerja/NIP + login publik diarahkan + sisanya utuh',
  !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && !/\bnip\b/i.test(landing) && !/pangkat/i.test(landing)
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && srv.includes("res.redirect(302, 'https://monalisa.elbar.my.id/')")
  && landing.includes('jenjang-pejabat')
  && landing.includes('marquee-elbar')
  && landing.includes('footer-wordmark')
  && landing.includes('.peta-bebas{background:none;border:none'));
cek('CMS Admin TU kartu objek + simpan endpoint objek',
  app.includes('Pengumuman, Keberhasilan, Sektor &amp; Mitra')
  && app.includes("api('/api/admin-landing/objek'")
  && app.includes('afSimpanObjekLanding')
  && app.includes('terpisah dari saklar statistik agregat'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v361-'));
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
  const port = 39161 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v361-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}

function ambilHost(port, jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { Host: host } }, (res) => {
      let isi = '';
      res.on('data', d => { isi += d; });
      res.on('end', () => resolve({ status: res.statusCode,
        badan: isi, location: res.headers.location || '' }));
    });
    req.on('error', reject);
    req.end();
  });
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
const JPEG_KECIL = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////'
  + '2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
  'base64');

const dir = buatSandbox();
console.log('== Sandbox fase 1: seed objek + pelatihan ==');
let sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('API publik objek: pengumuman + 583/100 + sektor 42 + mitra kosong',
    pub.objek && pub.objek.pengumuman
    && pub.objek.keberhasilan.bekerja === 583
    && pub.objek.keberhasilan.wirausaha === 100
    && pub.objek.sektor.length === 42
    && pub.objek.mitra.length === 0,
    JSON.stringify(pub.objek).slice(0, 300));
  const judulPelatihan = new Set(lib.SEED_PELATIHAN_V361.map(x => x.judul));
  const pelatihan = (pub.berita || []).filter(b => judulPelatihan.has(b.judul));
  cek('11 pelatihan seed tampil kategori Kegiatan Bimker belum berfoto',
    pelatihan.length === 11
    && pelatihan.every(b => b.kategori === 'Kegiatan Bimker' && b.foto === null),
    JSON.stringify(pelatihan.map(b => b.judul)).slice(0, 300));
  cek('API publik tanpa Siap Kerja/nama peserta/NIP',
    !/siap\s*kerja/i.test(JSON.stringify(pub))
    && !/"nip"\s*:/i.test(JSON.stringify(pub)));
  const html = await (await fetch(sv.base + '/landing')).text();
  cek('halaman landing struktur baru + bersih Monalisa/Siap Kerja',
    html.includes('id="pengumuman"') && html.includes('id="mitra"')
    && html.includes('Pelatihan &amp; Kegiatan')
    && !/monalisa/i.test(html.replaceAll('https://monalisa.elbar.my.id/', ''))
    && !/siap\s*kerja/i.test(html));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  let r = await fetch(sv.base + '/api/admin-landing',
    { headers: { Cookie: admin.cookie } });
  let d = await r.json();
  cek('Admin TU membaca objek CMS seed',
    r.ok && d.objek && d.objek.keberhasilan.bekerja === 583
    && d.objek.sektor.length === 42);
  r = await fetch(sv.base + '/api/admin-landing/objek', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
    body: JSON.stringify({
      pengumuman: { aktif: 1, judul: 'Pengumuman Uji',
        isi: 'Isi uji.', tautan: '', teks_tombol: '' },
      keberhasilan: { tampil: 1, bekerja: 600, wirausaha: 110,
        keterangan: 'Keterangan uji.' },
      sektor: [{ nama: 'Sektor Uji', jumlah: 7 }],
      mitra: [{ nama: 'Mitra Uji', keterangan: 'Keterangan mitra.',
        tautan: 'https://example.com/', aktif: 1 }],
    }) });
  cek('Admin TU menyimpan objek CMS', r.ok);
  const pub2 = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('ubahan Admin TU tampil publik (600/110 + mitra uji)',
    pub2.objek.keberhasilan.bekerja === 600
    && pub2.objek.mitra.length === 1
    && pub2.objek.mitra[0].nama === 'Mitra Uji'
    && pub2.objek.pengumuman.judul === 'Pengumuman Uji');
} finally { await sv.berhenti(); }

console.log('== Sandbox fase 2: foto pelatihan + seed tidak menimpa Admin ==');
{
  const folderFoto = path.join(dir, 'data', 'landing-foto');
  mkdirSync(path.join(folderFoto, 'seed-v361'), { recursive: true });
  for (const f of lib.SEED_PELATIHAN_V361) {
    writeFileSync(path.join(folderFoto, 'seed-v361', f.berkas),
      Buffer.concat([JPEG_KECIL, Buffer.from('V361-' + f.berkas)]));
  }
}
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  const judulPelatihan = new Set(lib.SEED_PELATIHAN_V361.map(x => x.judul));
  const pelatihan = (pub.berita || []).filter(b => judulPelatihan.has(b.judul));
  cek('restart: 11 pelatihan berfoto, ubahan objek Admin tidak ditimpa seed',
    pelatihan.length === 11 && pelatihan.every(b => b.foto)
    && pub.objek.keberhasilan.bekerja === 600
    && pub.objek.mitra[0].nama === 'Mitra Uji',
    JSON.stringify(pelatihan.map(b => b.foto)).slice(0, 300));
  const r = await fetch(sv.base + pelatihan[0].foto);
  cek('foto pelatihan publik terlayani JPEG',
    r.ok && (r.headers.get('content-type') || '').includes('jpeg'));
  const rLogin = await ambilHost(sv.port, '/login', 'elbar.my.id');
  cek('/login Host publik tetap diarahkan 302 alamat petugas',
    rLogin.status === 302
    && rLogin.location === 'https://monalisa.elbar.my.id/',
    JSON.stringify(rLogin).slice(0, 200));
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
