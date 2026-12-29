// Uji v2.75 — Form consent dulu sebelum klien tanda tangan
// asesmen (Fayhsa 22 Des 2026: "sebelum klien ttd tunjukkan
// dulu form consentnya baru ttd dia"). Modal Tanda Tangan
// Klien dua langkah: langkah 1 baca form consent lengkap
// (identitas registrasi + petugas + tanggal, tanpa skor),
// langkah 2 canvas jari + kembali membaca consent. Teks
// consent satu sumber CONSENT_ASESMEN (definisi server =
// dokumen Lembar Persetujuan). Alur simpan v2.73 tetap.
// Data samaran, sandbox kosong.
// Jalankan: node tools/test-v275.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const lib = readFileSync('lib/asesmen-v269.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js + lib asesmen',
  nodeCheck('server.js') && nodeCheck('public/app.js')
  && nodeCheck('lib/asesmen-v269.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.75 di arsip sesudah v2.74 + aturan hidup consent dulu',
  arsip.indexOf('## Definisi v2.75') > arsip.indexOf('## Definisi v2.74')
  && agents.includes('Form consent dulu sebelum klien tanda tangan asesmen')
  && agents.includes('(v2.75'));
cek('teks consent satu sumber di lib, dikirim definisi, dipakai dokumen persetujuan',
  lib.includes('const CONSENT_ASESMEN = {')
  && srv.includes('consent: asesmenV269.CONSENT_ASESMEN')
  && srv.includes('const consent = asesmenV269.CONSENT_ASESMEN;')
  && srv.includes('{ t: \'ol\', items: consent.items }')
  && srv.includes('teks: consent.penutup'));
cek('tidak ada teks consent dobel di server/app (butir hanya di lib)',
  !srv.includes('Diwawancarai sebagai subjek asesmen')
  && !app.includes('Diwawancarai sebagai subjek asesmen')
  && !app.includes('Pernyataan ini saya tandatangani')
  && lib.includes('Diwawancarai sebagai subjek asesmen'));

const modalMulai = app.indexOf('function openTtdKlienAsesmen()');
const modalAkhir = app.indexOf('function hapusTtdKlienCanvas()');
const modal = app.slice(modalMulai, modalAkhir);
cek('modal dua langkah: consent dulu (langkah 1), canvas sesudahnya (langkah 2 tersembunyi)',
  modal.includes('id="consentLangkah1V275"')
  && modal.includes('Langkah 1 dari 2 — Baca form persetujuan')
  && modal.includes('Saya sudah membaca — Lanjut Tanda Tangan')
  && modal.includes('id="consentLangkah2V275" hidden')
  && modal.includes('Langkah 2 dari 2 — Tanda tangan')
  && modal.indexOf('consentLangkah1V275') < modal.indexOf('ttdKlienCanvas')
  && modal.indexOf('Saya sudah membaca') < modal.indexOf('ttdKlienCanvas'));
cek('langkah consent: judul + identitas registrasi + petugas + tanggal dari definisi',
  modal.includes('esc(consent.judul)')
  && modal.includes('esc(consent.pembukaIdentitas)')
  && modal.includes("'Nama Lengkap'") && modal.includes("'Tanggal Lahir'")
  && modal.includes("'Jenis Kelamin'") && modal.includes("'Nomor Register'")
  && modal.includes("'Status Pidana'") && modal.includes("'Lokasi Menjalani Pidana'")
  && modal.includes('esc(consent.pembuka)')
  && modal.includes('(consent.items || []).map')
  && modal.includes('esc(consent.penutup)')
  && modal.includes('Petugas asesmen:')
  && modal.includes('ASESMEN_FORM.petugas_nama')
  && modal.includes('Jakarta, ${fmtTgl(tglPelaksanaan)}')
  && app.includes('consent_klien: d.klien ? {'));
cek('langkah tanda tangan: kembali membaca consent + Hapus/Batal/Selesai, coretan tidak hilang',
  modal.includes('function consentLanjutTtdV275()')
  && modal.includes('function consentKembaliV275()')
  && modal.includes('Baca lagi persetujuan')
  && modal.includes('canvas._siapV275')
  && modal.includes('hapusTtdKlienCanvas()')
  && modal.includes('simpanTtdKlienAsesmen()'));
cek('tanpa skor/hasil di kedua langkah modal',
  !modal.includes('asesmenRingkasan') && !modal.includes('risiko_detail')
  && !modal.includes('nilaiFinal') && !modal.includes('RENDAH')
  && !modal.includes('36,86') && !modal.includes('KATEGORI'));
cek('canvas kosong tetap ditolak + catatan jawaban diubah sesudah ttd tetap ada',
  app.includes("toast('Klien belum tanda tangan")
  && app.includes('jawaban diubah sesudah klien tanda tangan'));
cek('CSS consent terbaca HP: huruf besar, bisa digulir, langkah tersembunyi benar-benar hilang',
  css.includes('.consent-isi{font-size:var(--fs-17)')
  && css.includes('overflow-y:auto')
  && css.includes('.ttd-klien-kartu [hidden]{display:none!important}'));
cek('login tidak disentuh blok modal v2.75',
  !modal.includes('loginView') && !modal.includes('formLogin'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v275-'));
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
let portBerikut = 32750 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v274-rahasia-sandbox' };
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


console.log('== Sandbox v2.75 ==');
const PNG_TTD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAAA8CAYAAAAjW/WRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAABpElEQVR4nO3XsVFEQRDEUIKYYDvijYMEwKEokPEMJaAe7b/7uNsDB25gXzr4IEYcbmDfOhCIQARyAnEEHoL3Ewe+IA7H43ECcQQegucL4gg8BPe7DvzEEpWoTiCOwEPwfEEcgYfg/MRyBB6C91cO/AdxbB6cE4gj8BA8XxBH4CE4P7EcgYfg+Q/iCDwE9/8O/EkPjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHn0JsbWrxrxv6AAAAAElFTkSuQmCC';
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, nip] of [['pk_consent275', 'PK Consent 275', '199001012020012751'],
      ['pk_lain275', 'PK Lain 275', '199001012020012752']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_consent275', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain275', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);

  // 1) Definisi mengirim teks consent lengkap satu sumber.
  const def = await api(sv.base, pk.cookie, 'GET', '/api/asesmen/definisi');
  const consent = def.json && def.json.consent;
  cek('definisi: consent judul + pembuka + 4 butir + penutup',
    def.ok && consent
    && consent.judul === 'LEMBAR PERSETUJUAN (INFORMED CONSENT)'
    && consent.pembukaIdentitas === 'Saya yang bertanda tangan di bawah ini:'
    && String(consent.pembuka || '').includes('menyatakan bersedia untuk:')
    && Array.isArray(consent.items) && consent.items.length === 4
    && String(consent.penutup || '').includes('tidak ada paksaan'),
    def.status);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status)
    VALUES ('0001/DW/XII/2026','Klien Uji Consent','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif')`)
    .run(pk.id).lastInsertRowid);
  const kedId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id).lastInsertRowid);
  dbUji.close();

  // 2) Alur v2.73 tetap: ttd (sesudah consent) sebelum simpan
  //    ikut tersimpan sekali Simpan Asesmen.
  const simpan = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`, {
      kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22',
      tujuan: 'Perencanaan program re-integrasi CB',
      jawaban: { rriA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      ttd_klien_data_url: PNG_TTD,
    });
  cek('simpan sekali jalan: asesmen + tanda tangan klien tersimpan',
    simpan.ok && simpan.json.asesmen.ada_ttd_klien === true, simpan.status);
  const id = simpan.json.asesmen.id;

  // 3) Dokumen Lembar Persetujuan memuat teks consent yang
  //    sama persis dengan definisi (yang dibaca klien).
  const dok = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=persetujuan`);
  cek('dokumen persetujuan = teks consent definisi (judul/pembuka/4 butir/penutup) + identitas + ttd',
    dok.ok && dok.teks.includes(consent.judul)
    && dok.teks.includes(consent.pembukaIdentitas)
    && dok.teks.includes('Klien Uji Consent')
    && dok.teks.includes(consent.pembuka)
    && consent.items.every(i => dok.teks.includes(i))
    && dok.teks.includes(consent.penutup)
    && dok.teks.includes('Jakarta, 22 Desember 2026')
    && dok.teks.includes(PNG_TTD.slice(0, 60)),
    dok.status);

  // 4) Tanda tangan ulang sesudah simpan (melewati consent di
  //    modal) + hapus tetap jalan; PK bukan caseload ditolak.
  const ttdUlang = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${id}/ttd-klien`, { data_url: PNG_TTD });
  cek('tanda tangan ulang sesudah simpan tersimpan',
    ttdUlang.ok && ttdUlang.json.asesmen.ada_ttd_klien === true, ttdUlang.status);
  const ttdLain = await api(sv.base, pkLain.cookie, 'POST',
    `/api/asesmen/${id}/ttd-klien`, { data_url: PNG_TTD });
  const simpanLain = await api(sv.base, pkLain.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`, {
      kedudukan_id: kedId, jawaban: {}, ttd_klien_data_url: PNG_TTD });
  cek('PK bukan caseload ditolak 403 simpan+ttd maupun ttd ulang',
    ttdLain.status === 403 && simpanLain.status === 403,
    [ttdLain.status, simpanLain.status].join(','));
  const hapus = await api(sv.base, pk.cookie, 'DELETE',
    `/api/asesmen/${id}/ttd-klien`);
  cek('hapus tanda tangan klien tetap jalan',
    hapus.ok && hapus.json.asesmen.ada_ttd_klien === false, hapus.status);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
