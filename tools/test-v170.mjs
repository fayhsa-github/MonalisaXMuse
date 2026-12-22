// Uji v1.70 — Pengingat H-7 Hari Kerja (keputusan Fayhsa 16 Des 2026):
// H-7 pengakhiran yang jatuh Sabtu/Minggu/libur nasional/cuti bersama
// dimajukan ke hari kerja sebelumnya (contoh berakhir 31 Des 2026-
// 3 Jan 2027 -> pengingat Rabu 23 Des 2026), konsisten Profil 360 /
// Agenda / Beranda, tanggal akhir tidak berubah.
// Jalankan dari root salinan uji: node tools/test-v170.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const css = readFileSync('public/style.css', 'utf8');
const seedHub = JSON.parse(readFileSync('db/ref-hubungan.json', 'utf8'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v170-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32970 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v170', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, keluaran: () => keluaran, async berhenti() {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  return { ok: r.ok, status: r.status,
    cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    const lama = (await loginMentah(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sintaks + versi + definisi + satu helper ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.70 di AGENTS.md sebelum Sebelum push',
  agents.indexOf('## Definisi v1.70') >= 0
  && agents.indexOf('## Definisi v1.70') < agents.indexOf('## Sebelum push')
  && agents.includes('Pengingat H-7 Hari Kerja') && agents.includes('23 Des 2026'));
cek('server: satu helper tanggalPengingatH7 dipakai Agenda + Beranda',
  (srv.match(/function tanggalPengingatH7/g) || []).length === 1
  && srv.includes('const tgl_h7 = tanggalPengingatH7(kl.tgl_akhir)')
  && srv.includes('tgl_pengingat_h7: tanggalPengingatH7(x.tgl_akhir)')
  && srv.includes('const tglH7 = tanggalPengingatH7(r.tgl_akhir)'));
cek('browser: cermin tanggalPengingatH7 dipakai Profil 360 + Beranda, helper lama hilang',
  (app.match(/function tanggalPengingatH7/g) || []).length === 1
  && app.includes('const h7 = k.tgl_akhir ? tanggalPengingatH7(k.tgl_akhir) :')
  && app.includes('x.tgl_pengingat_h7 || tanggalPengingatH7(x.tgl_akhir)')
  && !app.includes('kurangHariKalender'));
cek('tidak ada hitungan tgl_akhir-7 kalender tersisa di server/browser',
  !srv.includes("date(tgl_akhir,'-7 days')") && !/tgl_akhir[^\n]*- 7/.test(srv)
  && !app.includes('kurangHariKalender'));
cek('sapu WhatsApp tetap tenggat Litmas saja (tanpa jalur H-7 pengakhiran)',
  srv.includes('async function sapuPengingatTenggat')
  && !/sapuPengingatTenggat[\s\S]{0,3000}tanggalPengingatH7/.test(srv));
cek('teks Profil/Beranda menyebut dimajukan ke hari kerja sebelumnya',
  app.includes('dimajukan ke hari kerja sebelumnya')
  && app.includes('tanggal jatuh tempo tidak berubah')
  && app.includes('pengingat pengakhiran H-7 sudah jatuh tempo'));

// Tabel kasus: [tgl_akhir, pengingat H-7 yang benar]
const KASUS = [
  ['2026-12-31', '2026-12-23'], // H-7 kalender 24 Des cuti bersama -> 23
  ['2027-01-01', '2026-12-23'], // 25 Des Natal -> 24 cuti -> 23
  ['2027-01-02', '2026-12-23'], // 26 Des Sabtu -> 25/24 libur -> 23
  ['2027-01-03', '2026-12-23'], // 27 Des Minggu -> 26/25/24 -> 23
  ['2027-01-13', '2027-01-06'], // Rabu biasa, tidak berubah
  ['2027-01-16', '2027-01-08'], // H-7 Sabtu 9 Jan -> Jumat 8
  ['2027-01-17', '2027-01-08'], // H-7 Minggu 10 Jan -> Jumat 8
  ['2027-01-12', '2027-01-04'], // H-7 5 Jan libur Isra Mikraj -> Senin 4
  ['2027-12-31', '2027-12-23'], // H-7 24 Des 2027 cuti bersama -> 23
];
// Cermin browser dievaluasi apa adanya dari public/app.js dengan
// daftar libur SKB yang sama seperti yang disajikan server.
const skb = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const daftarLibur = Object.entries(skb).filter(([t, d]) => /^\d{4}$/.test(t) && Array.isArray(d))
  .flatMap(([, d]) => d.map(x => x.tanggal));
cek('kalender SKB memuat 24+25 Des 2026 (cuti bersama + Natal)',
  daftarLibur.includes('2026-12-24') && daftarLibur.includes('2026-12-25'));
const potong = (sumber, awal, akhir) => {
  const i = sumber.indexOf(awal); const j = sumber.indexOf(akhir, i);
  if (i < 0 || j < 0) throw new Error('potongan tidak ketemu: ' + awal);
  return sumber.slice(i, j);
};
const kodeBrowser = [
  'const window = { HARI_LIBUR_SKB: ' + JSON.stringify(daftarLibur) + ' };',
  potong(app, 'const HARI_LIBUR_SKB_SET', 'function tambahHariKerja'),
  potong(app, 'function tanggalPengingatH7', 'function jenisLitmasByKode'),
  'return tanggalPengingatH7;',
].join('\n');
const h7Browser = new Function(kodeBrowser)();
for (const [akhir, harap] of KASUS) {
  cek(`browser H-7 ${akhir} -> ${harap}`, h7Browser(akhir) === harap, h7Browser(akhir));
}
cek('browser tanggal tidak sah -> kosong',
  h7Browser('') === '' && h7Browser(null) === '' && h7Browser('bukan-tanggal') === ''
  && h7Browser('2026-02-30') === '' && h7Browser('2026-13-01') === '');

console.log('== Sandbox: Agenda + Beranda konsisten untuk klien contoh ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login Registrasi', reg.ok);
  const dash0 = await api(sv.base, reg.cookie, 'GET', '/api/dashboard');
  const h7Awal = dash0.json.pengakhiranH7;
  // Klien aktif contoh per kasus (data contoh saja): terdaftar PB +
  // episode PB, tgl_akhir sesuai kasus. Tanggal akhir tidak diubah.
  const idPerAkhir = {};
  let urut = 0;
  for (const [akhir] of KASUS) {
    urut++;
    const r = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: `Klien Contoh H7 170-${urut}`, kategori: 'Dewasa', jenis_program: 'PB',
      no_register_lama: `PB.D/${1700 + urut}/I/2026`,
      tgl_mulai: '2026-06-01', tgl_akhir: akhir,
    });
    cek(`klien contoh berakhir ${akhir} dibuat`, r.ok && !!r.json.id, JSON.stringify(r.json).slice(0, 160));
    idPerAkhir[akhir] = r.json.id;
  }
  const agenda = await api(sv.base, reg.cookie, 'GET',
    '/api/agenda?dari=2026-12-01&sampai=2028-01-31');
  const itemH7 = (agenda.json.items || agenda.json || [])
    .filter(x => x.jenis === 'Pengingat Pengakhiran (H-7)');
  for (const [akhir, harap] of KASUS) {
    const item = itemH7.find(x => String(x.ref_id) === String(idPerAkhir[akhir]));
    cek(`Agenda H-7 berakhir ${akhir} bertanggal ${harap}`,
      !!item && item.tanggal === harap && item.tanggal === h7Browser(akhir),
      JSON.stringify(item || null).slice(0, 220));
    if (['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'].includes(akhir)) {
      cek(`Agenda ${akhir} berlabel dimajukan + jatuh tempo utuh di judul`,
        !!item && item.judul.includes(`jatuh tempo ${akhir}`)
        && item.judul.includes('dimajukan ke hari kerja sebelumnya'),
        item && item.judul);
    }
  }
  const dash = await api(sv.base, reg.cookie, 'GET', '/api/dashboard');
  const barisAkhir = dash.json.akhirBimbingan || [];
  for (const akhir of ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']) {
    const baris = barisAkhir.find(x => String(x.id) === String(idPerAkhir[akhir]));
    cek(`Beranda akhir ${akhir}: tgl_pengingat_h7 = 2026-12-23, tgl_akhir utuh`,
      !!baris && baris.tgl_pengingat_h7 === '2026-12-23'
      && String(baris.tgl_akhir).slice(0, 10) === akhir,
      JSON.stringify(baris && { tgl_akhir: baris.tgl_akhir, tgl_pengingat_h7: baris.tgl_pengingat_h7 }));
  }
  // Profil 360 data: tgl_akhir utuh (tanggal H-7 dihitung cermin browser
  // dari nilai yang sama — terbukti sama dengan Agenda/Beranda di atas).
  const profil = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + idPerAkhir['2026-12-31']);
  cek('Profil 360 klien 31 Des 2026: tgl_akhir utuh, H-7 browser 2026-12-23',
    String(profil.json.tgl_akhir).slice(0, 10) === '2026-12-31'
    && h7Browser(profil.json.tgl_akhir) === '2026-12-23'
    && profil.json.keaktifan === 'aktif',
    JSON.stringify({ tgl_akhir: profil.json.tgl_akhir, keaktifan: profil.json.keaktifan }));
  // Hitungan Beranda: klien yang pengingat H-7-nya sudah jatuh tempo
  // (berakhir 2 hari lagi -> H-7 kalender 5 hari lalu) menambah tepat 1.
  const hariIniJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const duaHariLagi = new Date(Date.parse(hariIniJakarta) + 2 * 86400000).toISOString().slice(0, 10);
  const rDue = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
    nama: 'Klien Contoh H7 Jatuh Tempo 170', kategori: 'Dewasa', jenis_program: 'PB',
    no_register_lama: 'PB.D/1799/I/2026', tgl_mulai: '2026-06-01', tgl_akhir: duaHariLagi,
  });
  const dash2 = await api(sv.base, reg.cookie, 'GET', '/api/dashboard');
  // Fixture kasus di atas hanya ikut terhitung bila pengingatnya memang
  // sudah jatuh tempo pada hari test dijalankan; hitung harapan dari
  // tabel kasus + klien jatuh tempo, relatif terhadap baseline.
  const hariIni = hariIniJakarta;
  const kasusJatuhTempo = KASUS.filter(([akhir, harap]) => harap <= hariIni && akhir >= hariIni).length;
  cek('hitungan Beranda pengakhiranH7 = baseline + pengingat jatuh tempo',
    rDue.ok && dash2.json.pengakhiranH7 === h7Awal + kasusJatuhTempo + 1,
    `awal=${h7Awal} kasus=${kasusJatuhTempo} sekarang=${dash2.json.pengakhiranH7} hariIni=${hariIni}`);
} finally {
  await sv.berhenti().catch(() => {});
}

console.log(`\nHasil v1.70: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
