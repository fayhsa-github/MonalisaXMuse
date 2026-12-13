// Uji v1.37 — Integrasi sprint Google Docs (Apps Script).
// Jalankan dari root salinan uji:  node tools/test-v137.mjs
// Backend Apps Script di-mock server lokal (127.0.0.1); TIDAK ada
// panggilan ke Google/WhatsApp sungguhan dan token di sini karangan.
// Server uji jalan di sandbox sementara (DB segar + salinan DB
// terintegrasi untuk migrasi legacy + angka dashboard) — DB utama
// tidak disentuh. Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const sprintApps = require('../lib/sprint-apps-script.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const TOKEN = 'token-sprint-uji-137-abcdef';
// Bentuk ter-encode token uji (sebagian karakter jadi %XX, seperti '#'
// menjadi %23 pada token sungguhan) + bentuk double-encoded-nya.
const encodeSebagian = (s) => [...s].map((c, i) => (i % 3 === 0
  ? '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0') : c)).join('');
const TOKEN_TERENCODE = encodeSebagian(TOKEN);
const TOKEN_DOUBLE = encodeURIComponent(TOKEN_TERENCODE);
const DOCX_UJI = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('docx-sprint-uji-v137')]);

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/sprint-apps-script.js', nodeCheck('lib/sprint-apps-script.js'));

// ---------- Unit: lib/sprint-apps-script ----------
console.log('== Unit: email, URL, DOCX ==');
cek('email valid dinormalisasi huruf kecil',
  sprintApps.normalisasiEmailGoogle('  PK.Uji@Gmail.COM ') === 'pk.uji@gmail.com');
cek('email kosong -> null, tidak valid -> false',
  sprintApps.normalisasiEmailGoogle('') === null
  && sprintApps.normalisasiEmailGoogle('bukan-email') === false
  && sprintApps.normalisasiEmailGoogle('a@b') === false
  && sprintApps.normalisasiEmailGoogle('a b@c.com') === false);
cek('URL https diterima, http luar ditolak, http localhost diterima (uji)',
  sprintApps.urlAppsScriptValid('https://script.google.com/macros/s/ABC/exec')
  && !sprintApps.urlAppsScriptValid('http://contoh.com/exec')
  && sprintApps.urlAppsScriptValid('http://127.0.0.1:9999/exec')
  && !sprintApps.urlAppsScriptValid('bukan url')
  && !sprintApps.urlAppsScriptValid('https://user:pass@script.google.com/exec'));
cek('DOCX base64 sah terdekode, sampah ditolak',
  !!sprintApps.dekodeDocxBase64(DOCX_UJI.toString('base64'))
  && sprintApps.dekodeDocxBase64(Buffer.from('bukan zip').toString('base64')) === null
  && sprintApps.dekodeDocxBase64('!!!') === null
  && sprintApps.dekodeDocxBase64('') === null);
cek('nama file DOCX aman dari path',
  sprintApps.namaFileDocxAman('../../jahat', 'Sprint.docx') === 'jahat.docx'
  && sprintApps.namaFileDocxAman('', 'Sprint Litmas.docx') === 'Sprint Litmas.docx');

console.log('== Unit: kirimPermintaanSprint (fetch stub) ==');
let panggilanKeluar = 0;
const tanpaKonfig = await sprintApps.kirimPermintaanSprint({
  url: '', token: '', emailPk: 'pk@gmail.com',
  fetchImpl: async () => { panggilanKeluar++; throw new Error('tidak boleh'); },
});
cek('tanpa konfigurasi: dilewati + 0 panggilan keluar',
  tanpaKonfig.ok === false && tanpaKonfig.dilewati === true && panggilanKeluar === 0);
const tanpaEmail = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN, emailPk: '',
  fetchImpl: async () => { panggilanKeluar++; throw new Error('tidak boleh'); },
});
cek('email PK kosong: dilewati + 0 panggilan keluar',
  tanpaEmail.ok === false && tanpaEmail.dilewati === true && panggilanKeluar === 0);
let payloadTertangkap = null;
const suksesUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'tugas-1-pk-2', emailPk: 'PK@Gmail.com', noHpPk: '6281234567890',
  data: { nama_klien: 'Klien Uji', field_liar: 'rahasia-lain' },
  fetchImpl: async (url, opts) => {
    payloadTertangkap = JSON.parse(opts.body);
    return {
      ok: true,
      text: async () => JSON.stringify({
        ok: true, url: 'https://docs.google.com/document/d/uji/edit',
        docx_base64: DOCX_UJI.toString('base64'),
        docx_nama: 'Sprint ' + TOKEN + '.docx', wa: 'terkirim ' + TOKEN,
      }),
    };
  },
});
cek('sukses: url + docx terbaca', suksesUnit.ok === true && !!suksesUnit.docx
  && suksesUnit.url.includes('docs.google.com'));
cek('payload hanya 17 placeholder + email/hp/request_id (v1.42 +kel/kec penjamin)',
  payloadTertangkap && Object.keys(payloadTertangkap.data).length === 17
  && !('field_liar' in payloadTertangkap.data)
  && payloadTertangkap.email_pk === 'pk@gmail.com'
  && payloadTertangkap.request_id === 'tugas-1-pk-2'
  && payloadTertangkap.data.nomor_urut === '…..');
cek('token yang digemakan layanan diredaksi dari hasil',
  !JSON.stringify({ ...suksesUnit, docx: undefined }).includes(TOKEN));
cek('wa di luar nilai dikenal dibuang (whitelist), nilai sah dipertahankan',
  suksesUnit.wa === null
  && sprintApps.waStatusSah('terkirim') === 'terkirim'
  && sprintApps.waStatusSah('dilewati-duplikat') === 'dilewati-duplikat'
  && sprintApps.waStatusSah('terkirim ' + TOKEN) === null
  && sprintApps.waStatusSah(TOKEN) === null);
// M1: URL hasil mengandung token utuh harus ditolak di lib, bukan
// diteruskan untuk disimpan ke litmas.sprint_url/log.
const urlTokenUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'tugas-9-pk-2', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({
    ok: true,
    text: async () => JSON.stringify({
      ok: true, url: 'https://docs.google.com/document/d/' + TOKEN + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN + '.docx', wa: 'terkirim ' + TOKEN,
    }),
  }),
});
cek('M1 unit: URL hasil mengandung token ditolak, token tidak di hasil',
  urlTokenUnit.ok === false && !!urlTokenUnit.alasan
  && !JSON.stringify(urlTokenUnit).includes(TOKEN),
  JSON.stringify(urlTokenUnit));
const TOKEN_ENCODE = 'token/sprint+uji=137';
const urlTokenEncodeUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN_ENCODE,
  requestId: 'tugas-10-pk-2', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({
    ok: true,
    text: async () => JSON.stringify({
      ok: true,
      url: 'https://docs.google.com/document/d/' + encodeURIComponent(TOKEN_ENCODE) + '/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint.docx', wa: 'terkirim',
    }),
  }),
});
cek('M1 unit: URL hasil mengandung token ter-encode juga ditolak',
  urlTokenEncodeUnit.ok === false && !JSON.stringify(urlTokenEncodeUnit).includes(TOKEN_ENCODE));
// M1 residu encoded: token ber-'#' ter-encode (%23), double-encoded
// (%2523), triple, dan campuran kedalaman per karakter — semua
// terdeteksi + teredaksi; '%' sah dan '%' rusak tidak ikut rusak.
const TOKEN_PAGAR = 'token#sprint-uji-137';
const pagarEncode = encodeURIComponent(TOKEN_PAGAR);
const pagarDouble = encodeURIComponent(pagarEncode);
const pagarTriple = encodeURIComponent(pagarDouble);
cek('M1 unit: token %23/double/triple/campuran terdeteksi + teredaksi',
  [TOKEN_PAGAR, pagarEncode, pagarDouble, pagarTriple,
    'tok%65n%23sprint-uji-137', 'token%2523sprint-uji-137']
    .every(bentuk => sprintApps.mengandungToken('x ' + bentuk + ' y', TOKEN_PAGAR)
      && sprintApps.bersihkanToken('Sprint ' + bentuk + '.docx', TOKEN_PAGAR) === 'Sprint ••••.docx'));
cek('M1 unit: nama normal ber-% sah tidak rusak, % rusak aman',
  sprintApps.bersihkanToken('Sprint 50%25 %20Uji 100%.docx', TOKEN_PAGAR) === 'Sprint 50%25 %20Uji 100%.docx'
  && !sprintApps.mengandungToken('Sprint 50%25.docx', TOKEN_PAGAR)
  && sprintApps.bersihkanToken('Sprint %zz %2 ' + pagarEncode + '.docx', TOKEN_PAGAR) === 'Sprint %zz %2 ••••.docx'
  && !sprintApps.mengandungToken('%zz %2 %', TOKEN_PAGAR));
const docxNamaEncodeUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'tugas-11-pk-2', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({
    ok: true,
    text: async () => JSON.stringify({
      ok: true, url: 'https://docs.google.com/document/d/uji/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN_TERENCODE + '.docx', wa: 'terkirim',
    }),
  }),
});
cek('M1 unit: docx_nama ter-encode dari backend teredaksi di hasil lib',
  docxNamaEncodeUnit.ok === true && docxNamaEncodeUnit.docxNama === 'Sprint ••••.docx'
  && !JSON.stringify({ ...docxNamaEncodeUnit, docx: undefined }).includes(TOKEN_TERENCODE),
  JSON.stringify(docxNamaEncodeUnit.docxNama));
const urlDoubleUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'tugas-12-pk-2', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({
    ok: true,
    text: async () => JSON.stringify({
      ok: true,
      url: 'https://docs.google.com/document/d/' + TOKEN_DOUBLE + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN_TERENCODE + '.docx', wa: 'terkirim',
    }),
  }),
});
cek('M1 unit: URL hasil double-encoded token ditolak, bentuk encoded tidak di hasil',
  urlDoubleUnit.ok === false && !!urlDoubleUnit.alasan
  && !JSON.stringify(urlDoubleUnit).includes(TOKEN_DOUBLE)
  && !JSON.stringify(urlDoubleUnit).includes(TOKEN_TERENCODE),
  JSON.stringify(urlDoubleUnit));
const gagalUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'x', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify({ ok: false, error: 'tidak diizinkan ' + TOKEN }) }),
});
cek('ditolak backend: alasan umum tanpa token',
  gagalUnit.ok === false && gagalUnit.alasan.includes('token rahasia tidak cocok')
  && !gagalUnit.alasan.includes(TOKEN));
const htmlUnit = await sprintApps.kirimPermintaanSprint({
  url: 'https://script.google.com/macros/s/ABC/exec', token: TOKEN,
  requestId: 'x', emailPk: 'pk@gmail.com', data: {},
  fetchImpl: async () => ({ ok: true, text: async () => '<html>login</html>' }),
});
cek('jawaban bukan JSON (deploy salah): gagal umum', htmlUnit.ok === false && !!htmlUnit.alasan);

// ---------- Statis: endpoint & UI ----------
console.log('== Statis: endpoint & UI v1.37 ==');
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
for (const ep of ["app.get('/api/admin-sprint'", "app.put('/api/admin-sprint/pengaturan'",
  "app.delete('/api/admin-sprint/pengaturan'", "app.get('/api/admin-sprint/log'",
  "app.post('/api/admin-sprint/log/:id/kirim-ulang'", "app.post('/api/sprint/callback'"]) {
  cek(`endpoint ${ep}`, srv.includes(ep));
}
// v1.39: pasangan pemicu lama diganti orkestrator satu pesan;
// kedua handler (penunjukan + alih) tetap memicunya tepat sekali.
cek('pemicu penunjukan + alih tugas terpasang (orkestrator v1.39)',
  (srv.match(/picuPenunjukanSatuPesan\(\{/g) || []).length === 2);
cek('UI kartu Draft Sprint + Log Draft Sprint di Admin Fonnte',
  app.includes('Draft Sprint Google Docs') && app.includes('Log Draft Sprint')
  && app.includes('afMuatSprint') && app.includes('Email Google'));
const seksiSprintUI = app.slice(app.indexOf('Draft Sprint Google Docs v1.37'), app.indexOf('Manajemen User ----------'));
cek('UI sprint tanpa detail internal (.env/SQLite/nama pustaka)',
  !/\.env|SQLite|mammoth|TipTap/i.test(seksiSprintUI));
cek('editor diskip: tidak ada dependensi editor baru',
  !readFileSync('package.json', 'utf8').match(/mammoth|tiptap/i));

// ---------- Sandbox server ----------
const akar = process.cwd();
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v137-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  if (existsSync(path.join(akar, 'hari-libur-skb-2026-2027.json'))) {
    cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  }
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32137 + Math.floor(Math.random() * 400);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v137', NODE_ENV: 'test', APPS_SCRIPT_TIMEOUT_MS: '700', ...envTambahan };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  return {
    base, anak, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
const semuaTeksRespons = [];
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie || '' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  semuaTeksRespons.push(teks);
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
function bacaDb(dir) {
  const { DatabaseSync } = require('node:sqlite');
  return new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
}
async function tungguLog(base, cookie, pred, maksMs = 15000) {
  const batas = Date.now() + maksMs;
  while (Date.now() < batas) {
    const r = await api(base, cookie, 'GET', '/api/admin-sprint/log?limit=50');
    const row = (r.json.rows || []).find(pred);
    if (row) return row;
    await tidur(300);
  }
  return null;
}
const subsetDashboard = (d) => d && ({
  totalKlien: d.totalKlien, klienAktif: d.klienAktif, klienBerakhir: d.klienBerakhir,
  klienBelumAktif: d.klienBelumAktif, klienLitmasSaja: d.klienLitmasSaja, litmasJalan: d.litmasJalan,
});

// Mock backend Apps Script lokal.
let mockMode = 'sukses';
const mockPayload = [];
const mockServer = createServer((req, res) => {
  let isi = '';
  req.on('data', c => { isi += c; });
  req.on('end', () => {
    let body = {};
    try { body = JSON.parse(isi || '{}'); } catch (e) { /* abaikan */ }
    mockPayload.push(body);
    const jawab = (obj) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(obj));
    };
    if (mockMode === 'lambat') { setTimeout(() => jawab({ ok: true, url: 'https://docs.google.com/document/d/lambat/edit', docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Lambat.docx', wa: 'dilewati' }), 3000); return; }
    if (body.secret !== TOKEN) return jawab({ ok: false, error: 'tidak diizinkan' });
    if (mockMode === 'gagal') return jawab({ ok: false, error: 'pembuatan draft sprint gagal ' + TOKEN });
    // M1: backend jahat/ceroboh menggemakan token di URL + nama + wa.
    if (mockMode === 'token-di-url') return jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/' + TOKEN + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN + '.docx',
      wa: 'terkirim ' + TOKEN,
    });
    // M1 residu: URL sah, tetapi docx_nama mengandung token ter-encode.
    if (mockMode === 'docx-nama-encoded') return jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/mock-' + body.request_id + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN_TERENCODE + '.docx',
      wa: 'terkirim',
    });
    // M1 residu: URL mengandung token double-encoded.
    if (mockMode === 'url-double-encoded') return jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/' + TOKEN_DOUBLE + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN_TERENCODE + '.docx',
      wa: 'terkirim ' + TOKEN_TERENCODE,
    });
    // URL sah tetapi file Word tidak terbaca -> TERKIRIM tanpa dokumen.
    if (mockMode === 'docx-invalid') return jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/mock-' + body.request_id + '/edit',
      docx_base64: Buffer.from('bukan zip docx').toString('base64'),
      docx_nama: 'Sprint Litmas Uji.docx',
      wa: 'terkirim',
    });
    return jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/mock-' + body.request_id + '/edit',
      id: 'mock-' + body.request_id,
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint Litmas Uji.docx',
      wa: 'terkirim',
    });
  });
});
await new Promise(r => mockServer.listen(0, '127.0.0.1', r));
const mockUrl = `http://127.0.0.1:${mockServer.address().port}/exec`;

const sandbox = buatSandbox(null);
try {
  console.log('== Fase A: belum dikonfigurasi + gerbang peran + email PK ==');
  const sv = await jalankanServer(sandbox);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    cek('login admin + kepala sandbox', admin.ok && kepala.ok);

    const ringkasAwal = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint');
    cek('belum dikonfigurasi: terkonfigurasi=false, token belum terpasang',
      ringkasAwal.ok && ringkasAwal.json.sprint.terkonfigurasi === false
      && ringkasAwal.json.sprint.token.terpasang === false
      && ringkasAwal.json.boleh_kelola === true, JSON.stringify(ringkasAwal.json));
    const ringkasKepala = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint');
    cek('kepala boleh lihat status, tidak boleh kelola',
      ringkasKepala.ok && ringkasKepala.json.boleh_kelola === false);
    for (const [nama, method, url, body] of [
      ['PUT pengaturan', 'PUT', '/api/admin-sprint/pengaturan', { url: mockUrl, token: TOKEN }],
      ['DELETE pengaturan', 'DELETE', '/api/admin-sprint/pengaturan', undefined],
      ['POST kirim-ulang', 'POST', '/api/admin-sprint/log/1/kirim-ulang', {}],
    ]) {
      const r = await api(sv.base, kepala.cookie, method, url, body);
      cek(`kepala ${nama} ditolak 403 (read-only)`, r.status === 403, `=${r.status}`);
    }
    cek('kepala boleh lihat log sprint',
      (await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log')).ok);
    for (const [username, password, peran] of [
      ['fayhsa', 'fayhsa123', 'PK'], ['kasubsi_reg', 'reg123', 'KASUBSI_REGISTRASI'], ['kasi_bkd', 'kasi123', 'KASI'],
    ]) {
      const sesi = await login(sv.base, username, password);
      const hasil = [];
      hasil.push((await api(sv.base, sesi.cookie, 'GET', '/api/admin-sprint')).status);
      hasil.push((await api(sv.base, sesi.cookie, 'GET', '/api/admin-sprint/log')).status);
      hasil.push((await api(sv.base, sesi.cookie, 'PUT', '/api/admin-sprint/pengaturan', { url: mockUrl, token: TOKEN })).status);
      hasil.push((await api(sv.base, sesi.cookie, 'DELETE', '/api/admin-sprint/pengaturan')).status);
      hasil.push((await api(sv.base, sesi.cookie, 'POST', '/api/admin-sprint/log/1/kirim-ulang', {})).status);
      cek(`${peran}: semua API admin sprint 403`, hasil.every(s => s === 403), hasil.join(','));
    }
    const cbBelumKonfig = await api(sv.base, '', 'POST', '/api/sprint/callback',
      { secret: TOKEN, request_id: 'tugas-1-pk-1', litmas_id: 1, url: 'https://docs.google.com/document/d/x/edit' });
    cek('callback sebelum konfigurasi ditolak 401', cbBelumKonfig.status === 401, `=${cbBelumKonfig.status}`);

    // Email Google PK: validasi + normalisasi.
    const pkEmailJelek = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk137jelek', nip: '199001012015011371', nama: 'PK Jelek 137', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', email_google: 'bukan-email',
    });
    cek('email Google tidak valid ditolak 400', pkEmailJelek.status === 400, `=${pkEmailJelek.status}`);
    const pk1 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk137satu', nip: '199001012015011372', nama: 'PK Satu 137', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0812-3456-7890', email_google: 'PK.Satu@Gmail.COM',
      pangkat_golongan: 'Penata (III/c)', jabatan: 'Pembimbing Kemasyarakatan Muda',
    });
    const pk2 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk137dua', nip: '199001012015011373', nama: 'PK Dua 137', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0813-4567-8901', email_google: 'pk.dua@gmail.com',
    });
    const pk3 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk137tiga', nip: '199001012015011374', nama: 'PK Tiga 137', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0814-5678-9012',
    });
    cek('tiga PK uji dibuat (2 beremail, 1 tanpa)', pk1.ok && pk2.ok && pk3.ok);
    const daftarUser = await api(sv.base, admin.cookie, 'GET', '/api/users');
    const pk1Row = daftarUser.json.find(u => u.id === pk1.json.id);
    cek('email Google tersimpan huruf kecil + tampil di daftar user',
      pk1Row && pk1Row.email_google === 'pk.satu@gmail.com', JSON.stringify(pk1Row && pk1Row.email_google));
    const ubahEmailJelek = await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pk3.json.id, { email_google: 'salah@@' });
    cek('ubah email Google tidak valid ditolak 400', ubahEmailJelek.status === 400, `=${ubahEmailJelek.status}`);

    async function buatKlienLitmas(nama, noPermintaan) {
      const klien = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
        nama, jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
      });
      const litmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
        klien_id: klien.json.id, no_permintaan: noPermintaan, pemohon: 'Lapas Uji 137',
        jenis_litmas: 'PB', tgl_permintaan: '2026-12-10',
      });
      return { klienId: klien.json.id, litmasId: litmas.json.id };
    }
    async function tunjuk(klienId, litmasId, pkId) {
      return api(sv.base, admin.cookie, 'POST', '/api/tugas', {
        pk_id: pkId, klien_id: klienId, litmas_id: litmasId, jenis_tugas: 'Litmas PB',
      });
    }

    // Penunjukan sebelum konfigurasi: tugas jadi, log DILEWATI.
    const a = await buatKlienLitmas('Klien Uji 137 A', '137/Lit.PB/01/XII/2026');
    const tugasA = await tunjuk(a.klienId, a.litmasId, pk1.json.id);
    cek('penunjukan sebelum konfigurasi tetap jadi', tugasA.ok && !!tugasA.json.id, JSON.stringify(tugasA.json));
    const logA = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === a.litmasId && r.status === 'DILEWATI');
    cek('log DILEWATI belum diatur tercatat',
      !!logA && /belum diatur/.test(logA.alasan || ''), JSON.stringify(logA));
    cek('mock tidak dipanggil sebelum konfigurasi', mockPayload.length === 0);

    console.log('== Fase B: konfigurasi + sukses mock + idempoten ==');
    const urlJelek = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: 'http://contoh.com/exec', token: TOKEN });
    cek('URL http luar ditolak 400', urlJelek.status === 400, `=${urlJelek.status}`);
    const tokenPendek = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: mockUrl, token: 'pendek' });
    cek('token terlalu pendek ditolak 400', tokenPendek.status === 400, `=${tokenPendek.status}`);
    const simpan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: mockUrl, token: TOKEN });
    cek('pengaturan tersimpan: aktif + token tersamar ••••cdef',
      simpan.ok && simpan.json.sprint.terkonfigurasi === true
      && simpan.json.sprint.token.tersamar === '••••cdef'
      && !simpan.teks.includes(TOKEN), JSON.stringify(simpan.json));
    const ringkasSesudah = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint');
    cek('audit pengaturan tampil tanpa nilai token',
      ringkasSesudah.json.audit.length >= 1
      && ringkasSesudah.json.audit[0].aksi === 'Pengaturan sprint disimpan'
      && !ringkasSesudah.teks.includes(TOKEN), JSON.stringify(ringkasSesudah.json.audit));

    const dashSebelum = subsetDashboard((await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json);
    const b = await buatKlienLitmas('Klien Uji 137 B', '137/Lit.PB/02/XII/2026');
    const tugasB = await tunjuk(b.klienId, b.litmasId, pk1.json.id);
    cek('penunjukan sukses mock: tugas jadi', tugasB.ok && !!tugasB.json.id);
    const logB = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === b.litmasId && r.status === 'TERKIRIM');
    cek('log TERKIRIM + sprint_url + dokumen + wa terkirim',
      !!logB && logB.sprint_url === `https://docs.google.com/document/d/mock-tugas-${tugasB.json.id}-pk-${pk1.json.id}/edit`
      && !!logB.dokumen_id && logB.wa_status === 'terkirim', JSON.stringify(logB));
    const payloadB = mockPayload[mockPayload.length - 1];
    cek('payload ke backend: request_id stabil, email/hp PK, 17 placeholder (v1.42)',
      payloadB.request_id === `tugas-${tugasB.json.id}-pk-${pk1.json.id}`
      && payloadB.email_pk === 'pk.satu@gmail.com'
      && payloadB.no_hp_pk === '6281234567890'
      && Object.keys(payloadB.data).length === 17
      && payloadB.data.nama_klien === 'Klien Uji 137 B'
      && payloadB.data.nama_pk === 'PK Satu 137'
      && payloadB.data.asal_surat === 'Lapas Uji 137'
      && payloadB.data.no_surat_pemohon === '137/Lit.PB/02/XII/2026'
      && payloadB.data.nomor_urut === '…..',
      JSON.stringify(payloadB));
    const litmasB = await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + b.litmasId);
    cek('litmas.sprint_url terisi dari hasil backend',
      litmasB.json.sprint_url === logB.sprint_url, JSON.stringify(litmasB.json.sprint_url));
    {
      const db = bacaDb(sandbox);
      const dok = db.prepare("SELECT * FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'").all(b.litmasId);
      cek('DOCX tersimpan sebagai dokumen klien (1 baris)',
        dok.length === 1 && dok[0].nama_asli === 'Sprint Litmas Uji.docx'
        && existsSync(path.join(sandbox, 'uploads', dok[0].nama_file)),
        JSON.stringify(dok));
      const isi = readFileSync(path.join(sandbox, 'uploads', dok[0].nama_file));
      cek('isi file DOCX utuh (PK zip)', isi.subarray(0, 2).toString() === 'PK' && isi.length === DOCX_UJI.length);
      db.close();
    }
    const dashSesudah = subsetDashboard((await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json);
    cek('angka dashboard tidak berubah oleh integrasi sprint',
      dashSesudah.klienAktif === dashSebelum.klienAktif
      && dashSesudah.klienBerakhir === dashSebelum.klienBerakhir
      && dashSesudah.totalKlien === dashSebelum.totalKlien + 1,
      JSON.stringify({ dashSebelum, dashSesudah }));

    // Idempoten: kirim ulang TERKIRIM ditolak; callback duplikat; alih bolak-balik.
    const ulangTerkirim = await api(sv.base, admin.cookie, 'POST', `/api/admin-sprint/log/${logB.id}/kirim-ulang`, {});
    cek('kirim ulang yang sudah TERKIRIM ditolak 400', ulangTerkirim.status === 400, `=${ulangTerkirim.status}`);
    const cbDuplikat = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: payloadB.request_id,
      url: 'https://docs.google.com/document/d/lain/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Duplikat.docx',
    });
    cek('callback request sama: duplikat, dokumen tidak dobel',
      cbDuplikat.ok && cbDuplikat.json.duplikat === true, JSON.stringify(cbDuplikat.json));
    const alihKePk2 = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'uji alih v137' });
    cek('alih tugas ke PK2 jadi', alihKePk2.ok);
    const logAlih = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === b.litmasId && r.pk_id === pk2.json.id && r.status === 'TERKIRIM');
    cek('alih tugas: draft baru atas nama PK2 (request baru)',
      !!logAlih && logAlih.jenis === 'ALIH_TUGAS' && !!logAlih.dokumen_id, JSON.stringify(logAlih));
    const panggilanSebelumBalik = mockPayload.length;
    const alihBalik = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk1.json.id, alasan_alih: 'uji alih balik v137' });
    cek('alih balik ke PK1 jadi', alihBalik.ok);
    const logBalik = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === b.litmasId && r.pk_id === pk1.json.id && r.status === 'DILEWATI' && /sudah dibuat/.test(r.alasan || ''));
    cek('alih balik: DILEWATI sudah dibuat, backend tidak dipanggil lagi',
      !!logBalik && mockPayload.length === panggilanSebelumBalik, JSON.stringify(logBalik));
    {
      const db = bacaDb(sandbox);
      const jml = db.prepare("SELECT COUNT(*) c FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'").get(b.litmasId).c;
      cek('total dokumen sprint Litmas B = 2 (PK1 + PK2, tanpa dobel)', jml === 2, `=${jml}`);
      db.close();
    }

    console.log('== Fase C: email kosong, backend gagal/lambat/mati, kirim ulang ==');
    const c = await buatKlienLitmas('Klien Uji 137 C', '137/Lit.PB/03/XII/2026');
    const panggilanSebelumC = mockPayload.length;
    const tugasC = await tunjuk(c.klienId, c.litmasId, pk3.json.id);
    cek('penunjukan PK tanpa email tetap jadi', tugasC.ok && !!tugasC.json.id);
    const logC = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === c.litmasId && r.status === 'DILEWATI');
    cek('email PK kosong: DILEWATI tercatat, backend tidak dipanggil',
      !!logC && /Email Google PK belum diisi/.test(logC.alasan || '')
      && mockPayload.length === panggilanSebelumC, JSON.stringify(logC));

    mockMode = 'gagal';
    const d = await buatKlienLitmas('Klien Uji 137 D', '137/Lit.PB/04/XII/2026');
    const tugasD = await tunjuk(d.klienId, d.litmasId, pk1.json.id);
    cek('penunjukan saat backend gagal tetap jadi', tugasD.ok && !!tugasD.json.id);
    const logD = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === d.litmasId && r.status === 'GAGAL');
    cek('backend gagal: log GAGAL alasan umum tanpa token',
      !!logD && !!logD.alasan && !logD.alasan.includes(TOKEN), JSON.stringify(logD));
    mockMode = 'sukses';
    const ulangD = await api(sv.base, admin.cookie, 'POST', `/api/admin-sprint/log/${logD.id}/kirim-ulang`, {});
    cek('kirim ulang dari log sesudah backend beres: TERKIRIM',
      ulangD.ok && ulangD.json.status === 'TERKIRIM', JSON.stringify(ulangD.json));

    mockMode = 'lambat';
    const e = await buatKlienLitmas('Klien Uji 137 E', '137/Lit.PB/05/XII/2026');
    const tugasE = await tunjuk(e.klienId, e.litmasId, pk1.json.id);
    cek('penunjukan saat backend lambat tetap jadi (tidak menunggu)', tugasE.ok && !!tugasE.json.id);
    const logE = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === e.litmasId && r.status === 'GAGAL');
    cek('timeout: log GAGAL tepat waktu', !!logE && /tepat waktu/.test(logE.alasan || ''), JSON.stringify(logE));
    mockMode = 'sukses';

    // Backend mati: arahkan URL ke port tertutup (token tetap).
    const portMati = portBerikut + 500;
    await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: `http://127.0.0.1:${portMati}/exec` });
    const f = await buatKlienLitmas('Klien Uji 137 F', '137/Lit.PB/06/XII/2026');
    const tugasF = await tunjuk(f.klienId, f.litmasId, pk1.json.id);
    cek('penunjukan saat backend mati tetap jadi', tugasF.ok && !!tugasF.json.id);
    const logF = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === f.litmasId && r.status === 'GAGAL');
    cek('backend mati: log GAGAL tidak terjangkau',
      !!logF && /tidak terjangkau/.test(logF.alasan || ''), JSON.stringify(logF));
    await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan', { url: mockUrl });

    console.log('== Fase D: callback ber-token ==');
    const g = await buatKlienLitmas('Klien Uji 137 G', '137/Lit.PB/07/XII/2026');
    const cbSalah = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: 'token-salah-123456', request_id: `litmas-${g.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/callback-g/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Callback.docx',
    });
    cek('callback token salah ditolak 401 tanpa bocor token',
      cbSalah.status === 401 && !cbSalah.teks.includes(TOKEN), `=${cbSalah.status}`);
    const cbBenar = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${g.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/callback-g/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Callback.docx', wa: 'terkirim',
    });
    cek('callback token benar diterima + dokumen tersimpan',
      cbBenar.ok && !!cbBenar.json.dokumen_id, JSON.stringify(cbBenar.json));
    const litmasG = await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + g.litmasId);
    cek('callback mengisi litmas.sprint_url',
      litmasG.json.sprint_url === 'https://docs.google.com/document/d/callback-g/edit');
    const cbUlang = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${g.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/callback-g/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Callback.docx',
    });
    cek('callback ulang: duplikat, dokumen tidak dobel',
      cbUlang.ok && cbUlang.json.duplikat === true);
    {
      const db = bacaDb(sandbox);
      const jml = db.prepare("SELECT COUNT(*) c FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'").get(g.litmasId).c;
      const logCb = db.prepare("SELECT status, jenis FROM sprint_integrasi_log WHERE litmas_id=? ORDER BY id").all(g.litmasId);
      cek('log callback tercatat (TERKIRIM lalu DILEWATI duplikat)',
        jml === 1 && logCb.length === 2 && logCb[0].status === 'TERKIRIM' && logCb[0].jenis === 'CALLBACK',
        JSON.stringify(logCb));
      db.close();
    }

    console.log('== Fase E: perbaikan verifikasi M1/M2/M3 + minor ==');
    const jumlahDokumen = (litmasId) => {
      const db = bacaDb(sandbox);
      const n = db.prepare("SELECT COUNT(*) c FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'").get(litmasId).c;
      db.close();
      return n;
    };
    const barisDb = (sql, ...args) => {
      const db = bacaDb(sandbox);
      const r = db.prepare(sql).get(...args);
      db.close();
      return r;
    };

    // M1 jalur langsung: URL hasil backend mengandung token -> ditolak
    // lib, tercatat GAGAL, token tidak tersimpan/terbaca di mana pun.
    mockMode = 'token-di-url';
    const h = await buatKlienLitmas('Klien Uji 137 H', '137/Lit.PB/08/XII/2026');
    const tugasH = await tunjuk(h.klienId, h.litmasId, pk1.json.id);
    cek('M1: penunjukan saat URL hasil ber-token tetap jadi', tugasH.ok && !!tugasH.json.id);
    const logH = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === h.litmasId && r.status === 'GAGAL');
    cek('M1: log GAGAL tanpa token di alasan/sprint_url/wa_status',
      !!logH && !JSON.stringify(logH).includes(TOKEN) && !logH.sprint_url && !logH.wa_status,
      JSON.stringify(logH));
    const litmasH = await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + h.litmasId);
    cek('M1: litmas.sprint_url tidak terisi token + dokumen tidak tersimpan',
      !litmasH.json.sprint_url && jumlahDokumen(h.litmasId) === 0,
      JSON.stringify(litmasH.json.sprint_url));
    const logKepalaH = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    cek('M1: respons log Kepala tidak mengandung token utuh',
      logKepalaH.ok && !logKepalaH.teks.includes(TOKEN));
    mockMode = 'sukses';

    // M1 jalur callback: url/docx_nama diredaksi, wa di-whitelist.
    const i = await buatKlienLitmas('Klien Uji 137 I', '137/Lit.PB/09/XII/2026');
    const cbToken = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${i.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/' + TOKEN + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN + '.docx', wa: 'terkirim ' + TOKEN,
    });
    cek('M1 callback: diterima + dokumen tersimpan', cbToken.ok && !!cbToken.json.dokumen_id,
      JSON.stringify(cbToken.json));
    const dokI = barisDb("SELECT nama_asli FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'", i.litmasId);
    const litmasI = barisDb('SELECT sprint_url FROM litmas WHERE id=?', i.litmasId);
    const logI = barisDb('SELECT sprint_url, wa_status FROM sprint_integrasi_log WHERE litmas_id=? ORDER BY id DESC', i.litmasId);
    cek('M1 callback: token utuh tidak di dokumen.nama_asli/sprint_url/log wa_status',
      !!dokI && !dokI.nama_asli.includes(TOKEN)
      && !!litmasI.sprint_url && !litmasI.sprint_url.includes(TOKEN)
      && !!logI && !String(logI.sprint_url).includes(TOKEN) && logI.wa_status === null,
      JSON.stringify({ dokI, litmasI, logI }));
    const logKepalaI = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    cek('M1 callback: respons log Kepala tetap tanpa token utuh',
      logKepalaI.ok && !logKepalaI.teks.includes(TOKEN));

    // M1 residu encoded jalur langsung: docx_nama ter-encode dari
    // backend tidak boleh tersimpan apa adanya di dokumen.nama_asli.
    mockMode = 'docx-nama-encoded';
    const q = await buatKlienLitmas('Klien Uji 137 Q', '137/Lit.PB/17/XII/2026');
    const tugasQ = await tunjuk(q.klienId, q.litmasId, pk1.json.id);
    const logQ = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === q.litmasId && r.status === 'TERKIRIM');
    const dokQ = barisDb("SELECT nama_asli, nama_file FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'", q.litmasId);
    cek('M1 langsung: docx_nama ter-encode teredaksi di dokumen.nama_asli/nama_file',
      tugasQ.ok && !!logQ && !!dokQ && dokQ.nama_asli === 'Sprint ••••.docx'
      && !dokQ.nama_asli.includes(TOKEN_TERENCODE) && !dokQ.nama_file.includes(TOKEN_TERENCODE)
      && !String(logQ.sprint_url).includes(TOKEN_TERENCODE),
      JSON.stringify({ dokQ, logQ }));
    mockMode = 'sukses';

    // M1 residu encoded jalur callback: docx_nama ter-encode sama.
    const r137 = await buatKlienLitmas('Klien Uji 137 R', '137/Lit.PB/18/XII/2026');
    const cbNamaEncode = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${r137.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/callback-r/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint ' + TOKEN_TERENCODE + '.docx', wa: 'terkirim',
    });
    const dokR = barisDb("SELECT nama_asli, nama_file FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'", r137.litmasId);
    cek('M1 callback: docx_nama ter-encode teredaksi di dokumen.nama_asli/nama_file',
      cbNamaEncode.ok && !!cbNamaEncode.json.dokumen_id && !!dokR
      && dokR.nama_asli === 'Sprint ••••.docx'
      && !dokR.nama_asli.includes(TOKEN_TERENCODE) && !dokR.nama_file.includes(TOKEN_TERENCODE),
      JSON.stringify({ cbNamaEncode: cbNamaEncode.json, dokR }));

    // M1 residu callback: URL double-encoded token teredaksi sebelum
    // tersimpan; nama dokumen normal ber-% sah tetap utuh.
    const s137 = await buatKlienLitmas('Klien Uji 137 S', '137/Lit.PB/19/XII/2026');
    const cbUrlDouble = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${s137.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/' + TOKEN_DOUBLE + '/edit',
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint 50%25 Uji.docx', wa: 'terkirim ' + TOKEN_TERENCODE,
    });
    const dokS = barisDb("SELECT nama_asli FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'", s137.litmasId);
    const litmasS = barisDb('SELECT sprint_url FROM litmas WHERE id=?', s137.litmasId);
    const logS = barisDb('SELECT sprint_url, wa_status FROM sprint_integrasi_log WHERE litmas_id=? ORDER BY id DESC', s137.litmasId);
    cek('M1 callback: URL double-encoded teredaksi di sprint_url/log, nama ber-% sah utuh',
      cbUrlDouble.ok && !!dokS && dokS.nama_asli === 'Sprint 50%25 Uji.docx'
      && !!litmasS.sprint_url && litmasS.sprint_url.includes('••••')
      && !litmasS.sprint_url.includes(TOKEN_DOUBLE) && !litmasS.sprint_url.includes(TOKEN_TERENCODE)
      && !!logS && !String(logS.sprint_url).includes(TOKEN_DOUBLE) && logS.wa_status === null,
      JSON.stringify({ dokS, litmasS, logS }));

    // M1 residu jalur langsung: URL double-encoded ditolak lib,
    // tercatat GAGAL, tidak tersimpan di sprint_url/dokumen/log.
    mockMode = 'url-double-encoded';
    const t137 = await buatKlienLitmas('Klien Uji 137 T', '137/Lit.PB/20/XII/2026');
    const tugasT = await tunjuk(t137.klienId, t137.litmasId, pk1.json.id);
    const logT = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === t137.litmasId && r.status === 'GAGAL');
    const litmasT = barisDb('SELECT sprint_url FROM litmas WHERE id=?', t137.litmasId);
    cek('M1 langsung: URL double-encoded ditolak, sprint_url/dokumen/log bersih',
      tugasT.ok && !!logT && !JSON.stringify(logT).includes(TOKEN_DOUBLE)
      && !JSON.stringify(logT).includes(TOKEN_TERENCODE) && !logT.sprint_url
      && !litmasT.sprint_url && jumlahDokumen(t137.litmasId) === 0,
      JSON.stringify({ logT, litmasT }));
    mockMode = 'sukses';
    const logKepalaEncoded = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    const logAdminEncoded = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    cek('M1 encoded: respons log Kepala/Admin tanpa token ter-encode/double',
      logKepalaEncoded.ok && logAdminEncoded.ok
      && !logKepalaEncoded.teks.includes(TOKEN_TERENCODE) && !logKepalaEncoded.teks.includes(TOKEN_DOUBLE)
      && !logAdminEncoded.teks.includes(TOKEN_TERENCODE) && !logAdminEncoded.teks.includes(TOKEN_DOUBLE));

    // M1 tampilan baris log lama: baris yang terlanjur tersimpan
    // ber-token double-encoded tetap teredaksi saat dibaca
    // Kepala/Admin.
    let idLogLama = null;
    {
      const { DatabaseSync } = require('node:sqlite');
      const dbTulis = new DatabaseSync(path.join(sandbox, 'data', 'monalisa.db'));
      const infoLama = dbTulis.prepare(`INSERT INTO sprint_integrasi_log
        (request_id,jenis,litmas_id,tugas_id,pk_id,status,alasan,sprint_url,dokumen_id,wa_status)
        VALUES (?,?,?,?,?,?,?,?,?,?)`)
        .run('uji-baris-lama-encoded', 'CALLBACK', null, null, null, 'GAGAL',
          'gagal ' + TOKEN_DOUBLE,
          'https://docs.google.com/document/d/' + TOKEN_DOUBLE + '/edit',
          null, 'terkirim ' + TOKEN_TERENCODE);
      idLogLama = Number(infoLama.lastInsertRowid);
      dbTulis.close();
    }
    const logKepalaLama = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    const barisLama = (logKepalaLama.json.rows || []).find(r => r.id === idLogLama);
    cek('M1 log lama: alasan/sprint_url double-encoded teredaksi di respons Kepala',
      !!barisLama && barisLama.alasan === 'gagal ••••'
      && barisLama.sprint_url === 'https://docs.google.com/document/d/••••/edit'
      && barisLama.wa_status === null
      && !logKepalaLama.teks.includes(TOKEN_DOUBLE) && !logKepalaLama.teks.includes(TOKEN_TERENCODE),
      JSON.stringify(barisLama));

    // M1 tautan sprint manual: double-encoded ditolak, tautan normal
    // ber-% sah diterima + tersimpan utuh.
    const klienManual = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
      nama: 'Klien Uji 137 U', jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
    });
    const litmasManualJelek = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
      klien_id: klienManual.json.id, no_permintaan: '137/Lit.PB/21/XII/2026',
      pemohon: 'Lapas Uji 137', jenis_litmas: 'PB', tgl_permintaan: '2026-12-10',
      sprint_url: 'https://docs.google.com/document/d/' + TOKEN_DOUBLE + '/edit',
    });
    cek('M1 manual: sprint_url double-encoded token ditolak 400 tanpa bocor',
      litmasManualJelek.status === 400 && !litmasManualJelek.teks.includes(TOKEN_DOUBLE),
      `=${litmasManualJelek.status} ` + litmasManualJelek.teks);
    const litmasManualSah = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
      klien_id: klienManual.json.id, no_permintaan: '137/Lit.PB/22/XII/2026',
      pemohon: 'Lapas Uji 137', jenis_litmas: 'PB', tgl_permintaan: '2026-12-10',
      sprint_url: 'https://docs.google.com/document/d/contoh%25sah/edit',
    });
    const litmasManualDb = litmasManualSah.ok
      ? barisDb('SELECT sprint_url FROM litmas WHERE id=?', litmasManualSah.json.id) : null;
    cek('M1 manual: sprint_url normal ber-% sah diterima + tersimpan utuh',
      litmasManualSah.ok && !!litmasManualDb
      && litmasManualDb.sprint_url === 'https://docs.google.com/document/d/contoh%25sah/edit',
      JSON.stringify({ litmasManualSah: litmasManualSah.json, litmasManualDb }));

    // M2: callback tanpa request_id ditolak 400, duplikatnya pun tidak
    // membuat dokumen.
    const j = await buatKlienLitmas('Klien Uji 137 J', '137/Lit.PB/10/XII/2026');
    const cbTanpaReq1 = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, litmas_id: j.litmasId, pk_id: pk1.json.id,
      url: 'https://docs.google.com/document/d/tanpa-request/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Tanpa Request.docx',
    });
    const cbTanpaReq2 = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: '   ', litmas_id: j.litmasId, pk_id: pk1.json.id,
      url: 'https://docs.google.com/document/d/tanpa-request/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Tanpa Request.docx',
    });
    cek('M2: callback tanpa request_id ditolak 400 (dua kali)',
      cbTanpaReq1.status === 400 && cbTanpaReq2.status === 400,
      `=${cbTanpaReq1.status},${cbTanpaReq2.status}`);
    cek('M2: duplikat tanpa request_id tidak membuat dokumen/sprint_url',
      jumlahDokumen(j.litmasId) === 0
      && !barisDb('SELECT sprint_url FROM litmas WHERE id=?', j.litmasId).sprint_url);

    // Minor: request_id menunjuk tugas/PK tidak ada -> 400, bukan 500,
    // tanpa dokumen yatim.
    const k = await buatKlienLitmas('Klien Uji 137 K', '137/Lit.PB/11/XII/2026');
    const cbTugasGaib = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `tugas-999999-pk-${pk1.json.id}`, litmas_id: k.litmasId,
      url: 'https://docs.google.com/document/d/gaib/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Gaib.docx',
    });
    const cbPkGaib = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${k.litmasId}-pk-999999`,
      url: 'https://docs.google.com/document/d/gaib/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Gaib.docx',
    });
    const cbGaibTanpaLitmas = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: 'tugas-999998-pk-999999',
      url: 'https://docs.google.com/document/d/gaib/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Gaib.docx',
    });
    cek('minor: callback tugas/PK tidak ada ditolak 400 (bukan 500)',
      cbTugasGaib.status === 400 && cbPkGaib.status === 400 && cbGaibTanpaLitmas.status === 400,
      `=${cbTugasGaib.status},${cbPkGaib.status},${cbGaibTanpaLitmas.status}`);
    cek('minor: callback gaib tidak membuat dokumen yatim',
      jumlahDokumen(k.litmasId) === 0
      && !barisDb('SELECT sprint_url FROM litmas WHERE id=?', k.litmasId).sprint_url);

    // M3 callback: Litmas terarsip ditolak 409 + log DILEWATI, tanpa
    // dokumen/sprint_url.
    const l = await buatKlienLitmas('Klien Uji 137 L', '137/Lit.PB/12/XII/2026');
    const arsipL = await api(sv.base, admin.cookie, 'POST', '/api/arsip/litmas/' + l.litmasId,
      { alasan: 'uji arsip v137' });
    cek('M3: Litmas L terarsip', arsipL.ok, JSON.stringify(arsipL.json));
    const cbArsip = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `litmas-${l.litmasId}-pk-${pk1.json.id}`,
      url: 'https://docs.google.com/document/d/arsip/edit',
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Arsip.docx', wa: 'terkirim',
    });
    const logL = barisDb('SELECT status, jenis, alasan FROM sprint_integrasi_log WHERE litmas_id=? ORDER BY id DESC', l.litmasId);
    cek('M3: callback Litmas terarsip ditolak 409 + log DILEWATI',
      cbArsip.status === 409 && !!logL && logL.status === 'DILEWATI'
      && logL.jenis === 'CALLBACK' && /terarsip/.test(logL.alasan || ''),
      `=${cbArsip.status} ` + JSON.stringify(logL));
    cek('M3: callback terarsip tidak menyimpan dokumen/sprint_url',
      jumlahDokumen(l.litmasId) === 0
      && !barisDb('SELECT sprint_url FROM litmas WHERE id=?', l.litmasId).sprint_url);

    // M3 kirim ulang log lama: Litmas lalu klien diarsipkan sesudah log
    // GAGAL terbentuk; kirim ulang DILEWATI dan backend tidak dipanggil
    // (data terarsip tidak dikirim ke Google).
    for (const [huruf, no, arsipJenis] of [
      ['M', '137/Lit.PB/13/XII/2026', 'litmas'],
      ['N', '137/Lit.PB/14/XII/2026', 'klien'],
    ]) {
      mockMode = 'gagal';
      const x = await buatKlienLitmas('Klien Uji 137 ' + huruf, no);
      const tugasX = await tunjuk(x.klienId, x.litmasId, pk1.json.id);
      const logGagalX = await tungguLog(sv.base, admin.cookie,
        r => r.litmas_id === x.litmasId && r.status === 'GAGAL');
      cek(`M3 ${huruf}: log GAGAL terbentuk sebelum arsip`, tugasX.ok && !!logGagalX);
      mockMode = 'sukses';
      const arsipX = await api(sv.base, admin.cookie,
        'POST', `/api/arsip/${arsipJenis}/` + (arsipJenis === 'litmas' ? x.litmasId : x.klienId),
        { alasan: 'uji arsip v137' });
      cek(`M3 ${huruf}: ${arsipJenis} terarsip`, arsipX.ok, JSON.stringify(arsipX.json));
      const panggilanSebelumX = mockPayload.length;
      const ulangX = await api(sv.base, admin.cookie, 'POST',
        `/api/admin-sprint/log/${logGagalX.id}/kirim-ulang`, {});
      cek(`M3 ${huruf}: kirim ulang data terarsip DILEWATI, backend tidak dipanggil`,
        ulangX.ok && ulangX.json.status === 'DILEWATI' && /terarsip/.test(ulangX.json.alasan || '')
        && mockPayload.length === panggilanSebelumX && jumlahDokumen(x.litmasId) === 0,
        JSON.stringify(ulangX.json));
      const logAdminX = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint/log?limit=50');
      const barisLogX = (logAdminX.json.rows || []).find(r => r.id === logGagalX.id);
      cek(`M3 ${huruf}: tombol kirim ulang log terarsip tidak ditawarkan`,
        !!barisLogX && barisLogX.bisa_kirim_ulang === false, JSON.stringify(barisLogX));
      if (arsipJenis === 'klien') {
        const cbArsipKlien = await api(sv.base, '', 'POST', '/api/sprint/callback', {
          secret: TOKEN, request_id: `litmas-${x.litmasId}-pk-${pk1.json.id}`,
          url: 'https://docs.google.com/document/d/arsip-klien/edit',
          docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Arsip Klien.docx',
        });
        cek('M3: callback klien terarsip juga ditolak 409 tanpa dokumen',
          cbArsipKlien.status === 409 && jumlahDokumen(x.litmasId) === 0,
          `=${cbArsipKlien.status}`);
      }
    }

    // Minor: TERKIRIM tanpa dokumen_id (DOCX invalid + URL valid)
    // boleh kirim ulang untuk mengambil DOCX; baris yang sama
    // dilengkapi, tidak ada baris TERKIRIM kedua/dokumen dobel.
    mockMode = 'docx-invalid';
    const o = await buatKlienLitmas('Klien Uji 137 O', '137/Lit.PB/15/XII/2026');
    const tugasO = await tunjuk(o.klienId, o.litmasId, pk1.json.id);
    const logO = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === o.litmasId && r.status === 'TERKIRIM');
    cek('minor: TERKIRIM tanpa dokumen_id tercatat (URL sah, DOCX invalid)',
      tugasO.ok && !!logO && !logO.dokumen_id && !!logO.sprint_url, JSON.stringify(logO));
    const logAdminO = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    const logKepalaO = await api(sv.base, kepala.cookie, 'GET', '/api/admin-sprint/log?limit=50');
    cek('minor: bisa_kirim_ulang true untuk Admin TU, false untuk Kepala',
      (logAdminO.json.rows || []).find(r => r.id === logO.id)?.bisa_kirim_ulang === true
      && (logKepalaO.json.rows || []).find(r => r.id === logO.id)?.bisa_kirim_ulang === false);
    mockMode = 'sukses';
    const ulangO = await api(sv.base, admin.cookie, 'POST',
      `/api/admin-sprint/log/${logO.id}/kirim-ulang`, {});
    const logOSesudah = barisDb('SELECT dokumen_id FROM sprint_integrasi_log WHERE id=?', logO.id);
    const jmlTerkirimO = barisDb(
      "SELECT COUNT(*) c FROM sprint_integrasi_log WHERE litmas_id=? AND status='TERKIRIM'", o.litmasId).c;
    cek('minor: kirim ulang mengambil DOCX, baris sama dilengkapi',
      ulangO.ok && ulangO.json.status === 'TERKIRIM' && ulangO.json.id === logO.id
      && !!logOSesudah.dokumen_id && jumlahDokumen(o.litmasId) === 1 && jmlTerkirimO === 1,
      JSON.stringify({ ulangO: ulangO.json, logOSesudah, jmlTerkirimO }));
    const ulangOLagi = await api(sv.base, admin.cookie, 'POST',
      `/api/admin-sprint/log/${logO.id}/kirim-ulang`, {});
    cek('minor: sesudah DOCX lengkap kirim ulang ditolak 400 lagi',
      ulangOLagi.status === 400 && jumlahDokumen(o.litmasId) === 1, `=${ulangOLagi.status}`);

    // Callback susulan juga melengkapi TERKIRIM tanpa dokumen_id.
    mockMode = 'docx-invalid';
    const p = await buatKlienLitmas('Klien Uji 137 P', '137/Lit.PB/16/XII/2026');
    const tugasP = await tunjuk(p.klienId, p.litmasId, pk1.json.id);
    const logP = await tungguLog(sv.base, admin.cookie,
      r => r.litmas_id === p.litmasId && r.status === 'TERKIRIM');
    mockMode = 'sukses';
    const cbSusulan = await api(sv.base, '', 'POST', '/api/sprint/callback', {
      secret: TOKEN, request_id: `tugas-${tugasP.json.id}-pk-${pk1.json.id}`,
      url: logP.sprint_url,
      docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Susulan.docx', wa: 'terkirim',
    });
    const logPSesudah = barisDb('SELECT dokumen_id FROM sprint_integrasi_log WHERE id=?', logP.id);
    cek('minor: callback susulan melengkapi DOCX baris TERKIRIM yang sama',
      !!logP && !logP.dokumen_id && cbSusulan.ok && !!cbSusulan.json.dokumen_id
      && Number(logPSesudah.dokumen_id) === Number(cbSusulan.json.dokumen_id)
      && jumlahDokumen(p.litmasId) === 1,
      JSON.stringify({ cbSusulan: cbSusulan.json, logPSesudah }));

    // Hapus pengaturan: kembali belum diatur, audit tercatat.
    const hapus = await api(sv.base, admin.cookie, 'DELETE', '/api/admin-sprint/pengaturan');
    cek('hapus pengaturan: terhapus + belum dikonfigurasi lagi',
      hapus.ok && hapus.json.terhapus === true && hapus.json.sprint.terkonfigurasi === false);
    const ringkasAkhir = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint');
    cek('audit hapus tercatat tanpa token',
      ringkasAkhir.json.audit.some(a => a.aksi === 'Pengaturan sprint dihapus')
      && !ringkasAkhir.teks.includes(TOKEN));

    cek('token utuh/ter-encode/double tidak pernah muncul di respons mana pun',
      !semuaTeksRespons.join('\n').includes(TOKEN)
      && !semuaTeksRespons.join('\n').includes(TOKEN_TERENCODE)
      && !semuaTeksRespons.join('\n').includes(TOKEN_DOUBLE));
  } finally {
    await sv.berhenti();
  }
  cek('token utuh/ter-encode/double tidak muncul di log server',
    !sv.keluaran().includes(TOKEN) && !sv.keluaran().includes(TOKEN_TERENCODE)
    && !sv.keluaran().includes(TOKEN_DOUBLE));
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// ---------- DB legacy terintegrasi: migrasi + restart idempotent ----------
console.log('== DB legacy terintegrasi: migrasi v1.37 ==');
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji legacy dilewati');
} else {
  const sandboxLegacy = buatSandbox(dbSumber);
  try {
    const hitungAwal = (() => {
      const db = bacaDb(sandboxLegacy);
      const hasil = {
        klien: db.prepare('SELECT COUNT(*) c FROM klien').get().c,
        litmas: db.prepare('SELECT COUNT(*) c FROM litmas').get().c,
        users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
        kolomEmail: db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'email_google'),
      };
      db.close();
      return hasil;
    })();
    console.log(`  .. DB legacy sebelum: klien=${hitungAwal.klien} litmas=${hitungAwal.litmas} users=${hitungAwal.users} email_google=${hitungAwal.kolomEmail ? 'sudah ada' : 'belum ada'}`);
    let dashLegacy1 = null;
    for (let putaran = 1; putaran <= 2; putaran++) {
      const sv = await jalankanServer(sandboxLegacy);
      try {
        const admin = await login(sv.base, 'admin', 'admin123');
        cek(`legacy putaran ${putaran}: login admin jalan`, admin.ok, `=${admin.status}`);
        const dash = subsetDashboard((await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json);
        console.log(`  .. dashboard legacy putaran ${putaran}: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belumAktif=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja} litmasJalan=${dash.litmasJalan}`);
        if (putaran === 1) dashLegacy1 = dash;
        else cek('restart idempotent: angka dashboard legacy sama persis',
          JSON.stringify(dash) === JSON.stringify(dashLegacy1),
          JSON.stringify({ dashLegacy1, dash }));
        const ringkas = await api(sv.base, admin.cookie, 'GET', '/api/admin-sprint');
        cek(`legacy putaran ${putaran}: integrasi belum diatur (perilaku lama utuh)`,
          ringkas.ok && ringkas.json.sprint.terkonfigurasi === false);
      } finally {
        await sv.berhenti();
      }
    }
    const db = bacaDb(sandboxLegacy);
    const kolom = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
    const tabelLog = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sprint_integrasi_log'").get();
    const hitungAkhir = {
      klien: db.prepare('SELECT COUNT(*) c FROM klien').get().c,
      litmas: db.prepare('SELECT COUNT(*) c FROM litmas').get().c,
      users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
      emailTerisi: db.prepare("SELECT COUNT(*) c FROM users WHERE email_google IS NOT NULL AND email_google<>''").get().c,
    };
    db.close();
    cek('migrasi legacy: kolom email_google + tabel log muncul',
      kolom.includes('email_google') && !!tabelLog);
    cek('data legacy utuh (klien/litmas/users sama, email lama kosong)',
      hitungAkhir.klien === hitungAwal.klien && hitungAkhir.litmas === hitungAwal.litmas
      && hitungAkhir.users === hitungAwal.users && hitungAkhir.emailTerisi === 0,
      JSON.stringify({ hitungAwal, hitungAkhir }));
  } finally {
    rmSync(sandboxLegacy, { recursive: true, force: true });
  }
}

mockServer.close();
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
