// Uji v1.39 — Notif WhatsApp satu pesan (penunjukan + link draft sprint).
// Jalankan dari root salinan uji:  node tools/test-v139.mjs
// Backend Apps Script di-mock server lokal (127.0.0.1) dan WhatsApp
// di-mock Fonnte (NODE_ENV=test + FONNTE_MOCK_MODE +
// FONNTE_MOCK_CAPTURE_FILE); TIDAK ada panggilan ke Google/WhatsApp
// sungguhan dan token di sini karangan. Server uji jalan di sandbox
// sementara (DB segar + salinan DB terintegrasi untuk angka
// dashboard) — DB utama tidak disentuh.
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const TOKEN_SPRINT = 'token-sprint-uji-139-abcdef';
const TOKEN_FONNTE = 'token-fonnte-uji-139-xyzabc';
const DOCX_UJI = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('docx-sprint-uji-v139')]);

console.log('== Sintaks + statis ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/fonnte.js', nodeCheck('lib/fonnte.js'));
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const fonnteLib = readFileSync('lib/fonnte.js', 'utf8');
cek('APP_VERSION tepat satu definisi = v1.45',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v1.45';"));
cek('orkestrator satu pesan terpasang di kedua handler (penunjukan + alih)',
  (srv.match(/picuPenunjukanSatuPesan\(\{/g) || []).length === 2);
cek('pasangan pemicu lama sudah tidak dipanggil handler',
  (srv.match(/picuPengingatPenunjukan\(\{/g) || []).length === 0
  && (srv.match(/picuSprintAppsScript\(\{/g) || []).length === 0);
cek('antrean berurutan per tugas ada, penjaga buang in-flight lama sudah tidak ada',
  srv.includes('antreanPenunjukan') && srv.includes('antrean.ekor.then')
  && !srv.includes('penunjukanSedangProses'));
cek('saringan link alih M2 ada (hasil integrasi PK lama tidak ikut ke PK baru)',
  srv.includes('sprintUrlBolehIkutAlih'));
cek('link alih diambil dari sprint_url baris TERKIRIM milik PK penerima (request_id tugas+PK)',
  srv.includes("SELECT sprint_url FROM sprint_integrasi_log WHERE request_id=? AND status='TERKIRIM'")
  && srv.includes('requestIdSprint(o.tugasId, litmas.id, o.pkId)'));
cek('batas tunggu dinyatakan: timeout backend 60 detik',
  srv.includes('batas tunggu = timeout') && srv.includes('60 detik'));
cek('tangkapan pesan mock hanya NODE_ENV=test',
  fonnteLib.includes('FONNTE_MOCK_CAPTURE_FILE')
  && fonnteLib.indexOf("process.env.NODE_ENV === 'test' && process.env.FONNTE_MOCK_MODE")
    < fonnteLib.indexOf('FONNTE_MOCK_CAPTURE_FILE'));
cek('redaksi template tidak diubah (baris tautan + menu Tugas Saya)',
  fonnteLib.includes('Anda dapat melihat draft surat perintah melalui link berikut:')
  && fonnteLib.includes('Sprint (Surat Perintah) dapat dilihat di Monalisa — menu Tugas Saya.'));

// ---------- Sandbox server ----------
const akar = process.cwd();
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v139-'));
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
let portBerikut = 32139 + Math.floor(Math.random() * 400);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = {
    ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v139', NODE_ENV: 'test',
    APPS_SCRIPT_TIMEOUT_MS: '700',
    FONNTE_TOKEN: TOKEN_FONNTE, FONNTE_MOCK_MODE: 'sukses',
    FONNTE_MOCK_CAPTURE_FILE: path.join(dir, 'capture-wa.jsonl'),
    ...envTambahan,
  };
  delete env.FONNTE_SAPU_SEKARANG;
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
function barisDb(dir, sql, ...args) {
  const db = bacaDb(dir);
  const r = db.prepare(sql).all(...args);
  db.close();
  return r;
}
function tangkapanWa(dir) {
  const f = path.join(dir, 'capture-wa.jsonl');
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8').split('\n').filter(Boolean).map(s => JSON.parse(s));
}
async function tungguCapture(dir, pred, maksMs = 15000) {
  const batas = Date.now() + maksMs;
  while (Date.now() < batas) {
    const rows = tangkapanWa(dir).filter(pred);
    if (rows.length) return rows;
    await tidur(100);
  }
  return [];
}
async function tungguDb(dir, sql, args, pred, maksMs = 15000) {
  const batas = Date.now() + maksMs;
  while (Date.now() < batas) {
    const rows = barisDb(dir, sql, ...args);
    if (pred(rows)) return rows;
    await tidur(150);
  }
  return barisDb(dir, sql, ...args);
}

// Mock backend Apps Script lokal: mode sukses / sukses-jeda (400ms) /
// sukses-jeda-600 (600ms, untuk skenario race alih cepat) / gagal /
// lambat (3000ms, melewati APPS_SCRIPT_TIMEOUT_MS=700).
let mockMode = 'sukses';
const mockPayload = [];
const mockSelesai = new Map(); // request_id -> timestamp backend menjawab
const mockServer = createServer((req, res) => {
  let isi = '';
  req.on('data', c => { isi += c; });
  req.on('error', () => {});
  res.on('error', () => {});
  req.on('end', () => {
    let body = {};
    try { body = JSON.parse(isi || '{}'); } catch (e) { /* abaikan */ }
    mockPayload.push(body);
    const jawab = (obj) => {
      mockSelesai.set(body.request_id, Date.now());
      try {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(obj));
      } catch (e) { /* klien sudah timeout/abort */ }
    };
    if (mockMode === 'lambat') {
      setTimeout(() => jawab({ ok: true, url: 'https://docs.google.com/document/d/lambat-139/edit', docx_base64: DOCX_UJI.toString('base64'), docx_nama: 'Sprint Lambat.docx', wa: 'dilewati' }), 3000);
      return;
    }
    if (body.secret !== TOKEN_SPRINT) return jawab({ ok: false, error: 'tidak diizinkan' });
    if (mockMode === 'gagal') return jawab({ ok: false, error: 'pembuatan draft sprint gagal ' + TOKEN_SPRINT });
    const sukses = () => jawab({
      ok: true,
      url: 'https://docs.google.com/document/d/mock-' + body.request_id + '/edit',
      id: 'mock-' + body.request_id,
      docx_base64: DOCX_UJI.toString('base64'),
      docx_nama: 'Sprint Litmas Uji.docx',
      wa: 'dilewati',
    });
    if (mockMode === 'sukses-jeda') { setTimeout(sukses, 400); return; }
    if (mockMode === 'sukses-jeda-600') { setTimeout(sukses, 600); return; }
    return sukses();
  });
});
await new Promise(r => mockServer.listen(0, '127.0.0.1', r));
const mockUrl = `http://127.0.0.1:${mockServer.address().port}/exec`;

const sandbox = buatSandbox(null);
const keluaranServer = [];
try {
  console.log('== Fase A: integrasi belum diatur = perilaku lama (WA langsung) ==');
  let sv = await jalankanServer(sandbox);
  let pk1, pk2, pk3, tugasB, litmasB;
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login admin sandbox', admin.ok);
    pk1 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk139satu', nip: '199001012015011391', nama: 'PK Satu 139', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0812-3456-7890', email_google: 'pk.satu139@gmail.com',
    });
    pk2 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk139dua', nip: '199001012015011392', nama: 'PK Dua 139', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0813-4567-8901', email_google: 'pk.dua139@gmail.com',
    });
    pk3 = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username: 'pk139tiga', nip: '199001012015011393', nama: 'PK Tiga 139', password: 'pkuji123',
      peran: 'PK', seksi: 'BKD', no_telp: '0814-5678-9012',
    });
    cek('tiga PK uji dibuat (2 beremail, 1 tanpa)', pk1.ok && pk2.ok && pk3.ok);

    async function buatKlienLitmas(nama, noPermintaan, tambahan = {}) {
      const klien = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
        nama, jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
      });
      const litmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
        klien_id: klien.json.id, no_permintaan: noPermintaan, pemohon: 'Lapas Uji 139',
        jenis_litmas: 'PB', tgl_permintaan: '2026-12-10', ...tambahan,
      });
      return { klienId: klien.json.id, litmasId: litmas.json.id };
    }
    async function tunjuk(klienId, litmasId, pkId) {
      const mulai = Date.now();
      const r = await api(sv.base, admin.cookie, 'POST', '/api/tugas', {
        pk_id: pkId, klien_id: klienId, litmas_id: litmasId, jenis_tugas: 'Litmas PB',
      });
      return { ...r, durasiMs: Date.now() - mulai, mulai };
    }
    const waUntuk = (noPermintaan) => tangkapanWa(sandbox)
      .filter(w => w.message.includes(noPermintaan));
    const logPengingat = (tugasId) => barisDb(sandbox,
      'SELECT * FROM pengingat_log WHERE tugas_id=? ORDER BY id', tugasId);
    const logSprint = (litmasId) => barisDb(sandbox,
      'SELECT * FROM sprint_integrasi_log WHERE litmas_id=? ORDER BY id', litmasId);

    const a = await buatKlienLitmas('Klien Uji 139 A', '139/Lit.PB/01/XII/2026');
    const tugasA = await tunjuk(a.klienId, a.litmasId, pk1.json.id);
    const waA = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/01/XII/2026'));
    cek('belum diatur: tugas jadi + tepat 1 WA langsung (tanpa menunggu backend)',
      tugasA.ok && waA.length === 1 && waA[0].timestamp - tugasA.mulai < 2000
      && waA[0].target === '6281234567890',
      JSON.stringify({ ok: tugasA.ok, jml: waA.length }));
    cek('belum diatur: WA tanpa link draft, teks menu Tugas Saya, tanpa localhost',
      waA.length === 1 && !waA[0].message.includes('docs.google.com')
      && waA[0].message.includes('menu Tugas Saya')
      && !/localhost|127\.0\.0\.1/.test(waA[0].message));
    const sprintA = await tungguDb(sandbox,
      'SELECT * FROM sprint_integrasi_log WHERE litmas_id=?', [a.litmasId], r => r.length >= 1);
    cek('belum diatur: log sprint DILEWATI seperti sekarang, backend 0 panggilan',
      sprintA.length === 1 && sprintA[0].status === 'DILEWATI'
      && /belum diatur/.test(sprintA[0].alasan || '') && mockPayload.length === 0,
      JSON.stringify(sprintA));
    cek('belum diatur: tepat 1 baris pengingat_log TERKIRIM',
      logPengingat(tugasA.json.id).length === 1
      && logPengingat(tugasA.json.id)[0].status === 'TERKIRIM'
      && logPengingat(tugasA.json.id)[0].jenis === 'PENUNJUKAN');

    console.log('== Fase B: backend sukses ber-jeda = 1 WA sesudah link diterima ==');
    const simpan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: mockUrl, token: TOKEN_SPRINT });
    cek('pengaturan integrasi tersimpan', simpan.ok && simpan.json.sprint.terkonfigurasi === true);
    mockMode = 'sukses-jeda';
    const b = await buatKlienLitmas('Klien Uji 139 B', '139/Lit.PB/02/XII/2026');
    litmasB = b.litmasId;
    tugasB = await tunjuk(b.klienId, b.litmasId, pk1.json.id);
    cek('penunjukan tidak menunggu backend (respons < jeda 400ms)',
      tugasB.ok && tugasB.durasiMs < 350, `durasi=${tugasB.durasiMs}ms`);
    await tidur(150);
    cek('WA belum terkirim selagi backend belum menjawab',
      waUntuk('139/Lit.PB/02/XII/2026').length === 0);
    const waB = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/02/XII/2026'));
    const linkB = `https://docs.google.com/document/d/mock-tugas-${tugasB.json.id}-pk-${pk1.json.id}/edit`;
    const selesaiB = mockSelesai.get(`tugas-${tugasB.json.id}-pk-${pk1.json.id}`);
    cek('tepat 1 WA, terkirim SESUDAH backend menjawab',
      waB.length === 1 && !!selesaiB && waB[0].timestamp >= selesaiB,
      JSON.stringify({ jml: waB.length, wa: waB[0] && waB[0].timestamp, selesaiB }));
    cek('isi WA memuat link draft + baris tautan template',
      waB.length === 1 && waB[0].message.includes(
        'Anda dapat melihat draft surat perintah melalui link berikut:\n' + linkB));
    cek('template utuh (judul, sapaan, rincian, srikandi, penutup)',
      waB.length === 1
      && waB[0].message.includes('*_LITMAS REMINDER_*')
      && waB[0].message.includes('Yth. PK Satu 139,')
      && waB[0].message.includes('Nama WBP : Klien Uji 139 B')
      && waB[0].message.includes('https://srikandi.arsip.go.id/')
      && waB[0].message.includes('*_Supported by Monalisa_*')
      && !/localhost|127\.0\.0\.1/.test(waB[0].message));
    const sprintB = logSprint(b.litmasId);
    cek('log sprint 1 baris TERKIRIM + sprint_url tersimpan',
      sprintB.length === 1 && sprintB[0].status === 'TERKIRIM'
      && sprintB[0].sprint_url === linkB
      && barisDb(sandbox, 'SELECT sprint_url FROM litmas WHERE id=?', b.litmasId)[0].sprint_url === linkB,
      JSON.stringify(sprintB));
    cek('log pengingat tepat 1 baris TERKIRIM',
      logPengingat(tugasB.json.id).length === 1
      && logPengingat(tugasB.json.id)[0].status === 'TERKIRIM');
    const dokB = barisDb(sandbox,
      "SELECT * FROM dokumen WHERE litmas_id=? AND jenis='Sprint Litmas'", b.litmasId);
    cek('DOCX tersimpan sebagai dokumen klien + file ada',
      dokB.length === 1 && existsSync(path.join(sandbox, 'uploads', dokB[0].nama_file)),
      JSON.stringify(dokB));
    cek('payload ke backend tidak membawa token Fonnte (hanya di Monalisa)',
      mockPayload.length >= 1
      && !JSON.stringify(mockPayload[mockPayload.length - 1]).includes(TOKEN_FONNTE));

    console.log('== Fase C: backend gagal = WA tetap terkirim tanpa link draft ==');
    mockMode = 'gagal';
    const c = await buatKlienLitmas('Klien Uji 139 C', '139/Lit.PB/03/XII/2026');
    const tugasC = await tunjuk(c.klienId, c.litmasId, pk1.json.id);
    const waC = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/03/XII/2026'));
    cek('backend gagal: tugas tetap terbentuk + tepat 1 WA tanpa link draft',
      tugasC.ok && !!tugasC.json.id && waC.length === 1
      && !waC[0].message.includes('docs.google.com')
      && waC[0].message.includes('menu Tugas Saya'),
      JSON.stringify({ ok: tugasC.ok, jml: waC.length }));
    const sprintC = logSprint(c.litmasId);
    cek('backend gagal: log sprint GAGAL, pengingat 1 TERKIRIM',
      sprintC.length === 1 && sprintC[0].status === 'GAGAL'
      && logPengingat(tugasC.json.id).length === 1
      && logPengingat(tugasC.json.id)[0].status === 'TERKIRIM',
      JSON.stringify(sprintC));

    // Link manual lama tetap ikut bila backend gagal.
    const d = await buatKlienLitmas('Klien Uji 139 D', '139/Lit.PB/04/XII/2026',
      { sprint_url: 'https://docs.google.com/document/d/manual-lama-139/edit' });
    const tugasD = await tunjuk(d.klienId, d.litmasId, pk1.json.id);
    const waD = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/04/XII/2026'));
    cek('backend gagal + link manual lama: WA memuat link manual lama',
      tugasD.ok && waD.length === 1
      && waD[0].message.includes('https://docs.google.com/document/d/manual-lama-139/edit'),
      JSON.stringify(waD.map(w => w.message.slice(-200))));

    console.log('== Fase D: backend timeout = WA sesudah batas, tidak dobel ==');
    mockMode = 'lambat';
    const e = await buatKlienLitmas('Klien Uji 139 E', '139/Lit.PB/05/XII/2026');
    const tugasE = await tunjuk(e.klienId, e.litmasId, pk1.json.id);
    cek('timeout: penunjukan tetap jadi + respons tidak menunggu',
      tugasE.ok && tugasE.durasiMs < 350, `durasi=${tugasE.durasiMs}ms`);
    const waE = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/05/XII/2026'));
    cek('timeout: WA tetap terkirim tanpa link sesudah batas 700ms',
      waE.length === 1 && waE[0].timestamp - tugasE.mulai >= 550
      && !waE[0].message.includes('docs.google.com')
      && waE[0].message.includes('menu Tugas Saya'),
      JSON.stringify({ jml: waE.length, selisih: waE[0] && waE[0].timestamp - tugasE.mulai }));
    const sprintE = logSprint(e.litmasId);
    cek('timeout: log sprint GAGAL tepat waktu, sprint_url tidak terisi',
      sprintE.length === 1 && sprintE[0].status === 'GAGAL'
      && /tepat waktu/.test(sprintE[0].alasan || '')
      && !barisDb(sandbox, 'SELECT sprint_url FROM litmas WHERE id=?', e.litmasId)[0].sprint_url,
      JSON.stringify(sprintE));
    // Tunggu backend akhirnya menjawab (3000ms) + jeda, pastikan tidak dobel.
    const batasLambat = Date.now() + 6000;
    while (!mockSelesai.has(`tugas-${tugasE.json.id}-pk-${pk1.json.id}`) && Date.now() < batasLambat) {
      await tidur(200);
    }
    await tidur(800);
    cek('timeout: backend akhirnya menjawab pun WA + log tetap tepat 1',
      waUntuk('139/Lit.PB/05/XII/2026').length === 1
      && logPengingat(tugasE.json.id).length === 1
      && logSprint(e.litmasId).length === 1);
    mockMode = 'sukses';

    console.log('== Fase E: email PK kosong = WA tanpa link, 0 panggilan backend ==');
    const panggilanSebelumE = mockPayload.length;
    const f = await buatKlienLitmas('Klien Uji 139 F', '139/Lit.PB/06/XII/2026');
    const tugasF = await tunjuk(f.klienId, f.litmasId, pk3.json.id);
    const waF = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/06/XII/2026'));
    const sprintF = logSprint(f.litmasId);
    cek('email kosong: 1 WA tanpa link ke PK3, log sprint DILEWATI, backend tidak dipanggil',
      tugasF.ok && waF.length === 1 && waF[0].target === '6281456789012'
      && !waF[0].message.includes('docs.google.com')
      && sprintF.length === 1 && sprintF[0].status === 'DILEWATI'
      && /Email Google PK belum diisi/.test(sprintF[0].alasan || '')
      && mockPayload.length === panggilanSebelumE,
      JSON.stringify({ jml: waF.length, sprintF }));

    console.log('== Fase F: alih tugas = 1 WA ke PK baru berisi link + catatan ==');
    const alih = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'uji alih v139' });
    const waAlih = await tungguCapture(sandbox,
      w => w.message.includes('139/Lit.PB/02/XII/2026') && w.target === '6281345678901');
    const linkAlih = `https://docs.google.com/document/d/mock-tugas-${tugasB.json.id}-pk-${pk2.json.id}/edit`;
    cek('alih tugas: tepat 1 WA ke PK baru berisi link draft PK2 persis, bukan link PK1',
      alih.ok && waAlih.length === 1 && waAlih[0].message.includes(linkAlih)
      && !waAlih[0].message.includes(linkB),
      JSON.stringify(waAlih.map(w => w.message.slice(-200))));
    cek('alih tugas: catatan pengalihan ada di pesan',
      waAlih.length === 1
      && waAlih[0].message.includes('Catatan: ini adalah pengalihan tugas dari PK sebelumnya.'));
    const logAlih = logPengingat(tugasB.json.id).filter(r => r.jenis === 'ALIH_TUGAS');
    const sprintAlih = logSprint(litmasB).filter(r => r.jenis === 'ALIH_TUGAS');
    cek('alih tugas: 1 pengingat ALIH_TUGAS TERKIRIM + 1 log sprint ALIH_TUGAS TERKIRIM',
      logAlih.length === 1 && logAlih[0].status === 'TERKIRIM' && logAlih[0].pk_id === pk2.json.id
      && sprintAlih.length === 1 && sprintAlih[0].status === 'TERKIRIM',
      JSON.stringify({ logAlih, sprintAlih }));

    // Alih balik ke PK1: draft sudah dibuat (DILEWATI) — WA tetap 1
    // dan memuat link draft PK1 sendiri (bukan litmas.sprint_url
    // terkini yang kini milik PK2, penulis terakhir).
    const sebelumBalik = waUntuk('139/Lit.PB/02/XII/2026').length;
    const panggilanSebelumBalik = mockPayload.length;
    const alihBalik = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk1.json.id, alasan_alih: 'uji alih balik v139' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasB.json.id, 'ALIH_TUGAS'], r => r.length >= 2);
    await tidur(400);
    const waBalik = waUntuk('139/Lit.PB/02/XII/2026').slice(sebelumBalik);
    cek('alih balik (sudah dibuat): tepat 1 WA berisi link PK1 persis (bukan link PK2), backend tidak dipanggil lagi',
      alihBalik.ok && waBalik.length === 1 && waBalik[0].target === '6281234567890'
      && waBalik[0].message.includes(linkB)
      && !waBalik[0].message.includes(linkAlih)
      && mockPayload.length === panggilanSebelumBalik,
      JSON.stringify(waBalik.map(w => w.message.slice(-200))));

    console.log('== Fase F2: race alih 3x cepat selagi backend ber-jeda (blocker B1) ==');
    // Persis probe verifier: penunjukan awal PK1, lalu alih cepat
    // PK1->PK2, PK2->PK1, PK1->PK2 selagi alih pertama masih
    // menunggu backend (jeda 600ms). Tidak ada kejadian yang boleh
    // hilang/terbalik: WA total 4 (1 penunjukan + 3 alih berurutan),
    // log ALIH_TUGAS 3 baris di kedua tabel.
    mockMode = 'sukses';
    const r = await buatKlienLitmas('Klien Uji 139 R', '139/Lit.PB/09/XII/2026');
    const tugasR = await tunjuk(r.klienId, r.litmasId, pk1.json.id);
    await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/09/XII/2026'));
    mockMode = 'sukses-jeda-600';
    const panggilanSebelumRace = mockPayload.length;
    const alihRace1 = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasR.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'race 1 ke PK2' });
    const alihRace2 = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasR.json.id,
      { pk_id: pk1.json.id, alasan_alih: 'race 2 balik PK1' });
    const alihRace3 = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasR.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'race 3 ke PK2 lagi' });
    cek('race: ketiga alih diterima handler selagi alih pertama in-flight',
      alihRace1.ok && alihRace2.ok && alihRace3.ok);
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasR.json.id, 'ALIH_TUGAS'], rows => rows.length >= 3, 20000);
    await tidur(600);
    const waRaceSemua = waUntuk('139/Lit.PB/09/XII/2026');
    const waRaceAlih = waRaceSemua.slice(1);
    cek('race: WA total tepat 4 (1 penunjukan + 3 alih), tidak ada yang hilang/dobel',
      waRaceSemua.length === 4 && waRaceAlih.length === 3,
      JSON.stringify(waRaceSemua.map(w => w.target)));
    cek('race: urutan WA alih = urutan kejadian (PK2, PK1, PK2)',
      waRaceAlih.map(w => w.target).join(',')
        === '6281345678901,6281234567890,6281345678901',
      JSON.stringify(waRaceAlih.map(w => w.target)));
    const linkRacePk1 = `https://docs.google.com/document/d/mock-tugas-${tugasR.json.id}-pk-${pk1.json.id}/edit`;
    const linkRacePk2 = `https://docs.google.com/document/d/mock-tugas-${tugasR.json.id}-pk-${pk2.json.id}/edit`;
    cek('race: tiap WA alih berisi link draft PK penerima persis (PK2, lalu PK1, lalu PK2 — bukan link penulis terakhir)',
      waRaceAlih.length === 3
      && waRaceAlih[0].message.includes(linkRacePk2)
      && !waRaceAlih[0].message.includes(linkRacePk1)
      && waRaceAlih[1].message.includes(linkRacePk1)
      && !waRaceAlih[1].message.includes(linkRacePk2)
      && waRaceAlih[2].message.includes(linkRacePk2)
      && !waRaceAlih[2].message.includes(linkRacePk1),
      JSON.stringify(waRaceAlih.map(w => w.message.slice(-160))));
    const logRacePengingat = logPengingat(tugasR.json.id).filter(x => x.jenis === 'ALIH_TUGAS');
    const logRaceSprint = logSprint(r.litmasId).filter(x => x.jenis === 'ALIH_TUGAS');
    cek('race: pengingat_log ALIH_TUGAS tepat 3 baris berurutan PK2/PK1/PK2 TERKIRIM',
      logRacePengingat.length === 3
      && logRacePengingat.map(x => x.pk_id).join(',')
        === [pk2.json.id, pk1.json.id, pk2.json.id].join(',')
      && logRacePengingat.every(x => x.status === 'TERKIRIM'),
      JSON.stringify(logRacePengingat));
    cek('race: sprint_integrasi_log ALIH_TUGAS tepat 3 baris (TERKIRIM, DILEWATI sudah dibuat, DILEWATI sudah dibuat)',
      logRaceSprint.length === 3
      && logRaceSprint.map(x => x.pk_id).join(',')
        === [pk2.json.id, pk1.json.id, pk2.json.id].join(',')
      && logRaceSprint[0].status === 'TERKIRIM'
      && logRaceSprint[1].status === 'DILEWATI' && /sudah dibuat/.test(logRaceSprint[1].alasan || '')
      && logRaceSprint[2].status === 'DILEWATI' && /sudah dibuat/.test(logRaceSprint[2].alasan || ''),
      JSON.stringify(logRaceSprint));
    cek('race: backend hanya dipanggil 1x untuk alih (dua alih berikutnya sudah dibuat)',
      mockPayload.length === panggilanSebelumRace + 1,
      `panggilan=${mockPayload.length - panggilanSebelumRace}`);
    mockMode = 'sukses';

    console.log('== Fase F3: M2 link hasil integrasi PK lama tidak ikut ke PK baru ==');
    // Penunjukan PK1 sukses -> sprint_url = link integrasi PK1.
    // Alih ke PK2 + backend gagal: WA PK2 TANPA link PK1.
    const m = await buatKlienLitmas('Klien Uji 139 M', '139/Lit.PB/10/XII/2026');
    const tugasM = await tunjuk(m.klienId, m.litmasId, pk1.json.id);
    await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/10/XII/2026'));
    const linkMPk1 = `https://docs.google.com/document/d/mock-tugas-${tugasM.json.id}-pk-${pk1.json.id}/edit`;
    const linkMPk2 = `https://docs.google.com/document/d/mock-tugas-${tugasM.json.id}-pk-${pk2.json.id}/edit`;
    const linkMPk3 = `https://docs.google.com/document/d/mock-tugas-${tugasM.json.id}-pk-${pk3.json.id}/edit`;
    cek('M2 persiapan: sprint_url tersimpan adalah link integrasi PK1',
      barisDb(sandbox, 'SELECT sprint_url FROM litmas WHERE id=?', m.litmasId)[0].sprint_url === linkMPk1);
    mockMode = 'gagal';
    const sebelumM2 = waUntuk('139/Lit.PB/10/XII/2026').length;
    const alihM2 = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasM.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'uji M2 backend gagal' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasM.json.id, 'ALIH_TUGAS'], rows => rows.length >= 1);
    await tidur(400);
    const waM2 = waUntuk('139/Lit.PB/10/XII/2026').slice(sebelumM2);
    cek('M2 backend gagal: tepat 1 WA ke PK2 TANPA link PK1 maupun link PK2 (belum dibuat), teks menu Tugas Saya',
      alihM2.ok && waM2.length === 1 && waM2[0].target === '6281345678901'
      && !waM2[0].message.includes(linkMPk1)
      && !waM2[0].message.includes(linkMPk2)
      && !waM2[0].message.includes('docs.google.com')
      && waM2[0].message.includes('menu Tugas Saya'),
      JSON.stringify(waM2.map(w => w.message.slice(-200))));
    const sprintM2 = logSprint(m.litmasId).filter(x => x.jenis === 'ALIH_TUGAS');
    cek('M2 backend gagal: log sprint ALIH_TUGAS GAGAL, sprint_url lama tidak berubah di DB',
      sprintM2.length === 1 && sprintM2[0].status === 'GAGAL'
      && barisDb(sandbox, 'SELECT sprint_url FROM litmas WHERE id=?', m.litmasId)[0].sprint_url === linkMPk1,
      JSON.stringify(sprintM2));
    // Alih lanjut ke PK3 (email kosong): WA PK3 juga tanpa link PK1.
    mockMode = 'sukses';
    const sebelumM2b = waUntuk('139/Lit.PB/10/XII/2026').length;
    const alihM2b = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasM.json.id,
      { pk_id: pk3.json.id, alasan_alih: 'uji M2 email kosong' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasM.json.id, 'ALIH_TUGAS'], rows => rows.length >= 2);
    await tidur(400);
    const waM2b = waUntuk('139/Lit.PB/10/XII/2026').slice(sebelumM2b);
    const sprintM2b = logSprint(m.litmasId).filter(x => x.jenis === 'ALIH_TUGAS');
    cek('M2 email kosong: tepat 1 WA ke PK3 TANPA link PK1/PK2/PK3, log sprint DILEWATI email',
      alihM2b.ok && waM2b.length === 1 && waM2b[0].target === '6281456789012'
      && !waM2b[0].message.includes(linkMPk1)
      && !waM2b[0].message.includes(linkMPk2)
      && !waM2b[0].message.includes(linkMPk3)
      && !waM2b[0].message.includes('docs.google.com')
      && sprintM2b.length === 2 && sprintM2b[1].status === 'DILEWATI'
      && /Email Google PK belum diisi/.test(sprintM2b[1].alasan || ''),
      JSON.stringify({ wa: waM2b.map(w => w.target), sprintM2b }));
    // Link manual Registrasi tetap ikut saat alih + backend gagal.
    mockMode = 'gagal';
    const n = await buatKlienLitmas('Klien Uji 139 N', '139/Lit.PB/11/XII/2026',
      { sprint_url: 'https://docs.google.com/document/d/manual-alih-139/edit' });
    const tugasN = await tunjuk(n.klienId, n.litmasId, pk1.json.id);
    await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/11/XII/2026'));
    const sebelumManual = waUntuk('139/Lit.PB/11/XII/2026').length;
    const alihManual = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasN.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'uji M2 link manual' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasN.json.id, 'ALIH_TUGAS'], rows => rows.length >= 1);
    await tidur(400);
    const waManual = waUntuk('139/Lit.PB/11/XII/2026').slice(sebelumManual);
    cek('M2 link manual: alih + backend gagal, WA PK baru tetap memuat link manual Registrasi persis (bukan link mock PK1/PK2)',
      alihManual.ok && waManual.length === 1 && waManual[0].target === '6281345678901'
      && waManual[0].message.includes('https://docs.google.com/document/d/manual-alih-139/edit')
      && !waManual[0].message.includes(
        `https://docs.google.com/document/d/mock-tugas-${tugasN.json.id}-pk-${pk1.json.id}/edit`)
      && !waManual[0].message.includes(
        `https://docs.google.com/document/d/mock-tugas-${tugasN.json.id}-pk-${pk2.json.id}/edit`),
      JSON.stringify(waManual.map(w => w.message.slice(-200))));
    mockMode = 'sukses';

    console.log('== Fase F4: integrasi dimatikan, alih balik = link PK penerima sendiri ==');
    // Tugas B kini di PK1, litmas.sprint_url = link PK2 (penulis
    // terakhir). Alih ke PK2 (sudah dibuat, WA ber-link PK2), matikan
    // integrasi, lalu alih balik ke PK1: jalur integrasi-mati tidak
    // menunggu proses sprint, tetapi WA harus tetap memuat link PK1
    // dari baris TERKIRIM miliknya, bukan link PK2 terkini.
    const sebelumF4 = waUntuk('139/Lit.PB/02/XII/2026').length;
    const alihF4a = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk2.json.id, alasan_alih: 'uji F4 ke PK2' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasB.json.id, 'ALIH_TUGAS'], rows => rows.length >= 3);
    await tidur(400);
    const waF4a = waUntuk('139/Lit.PB/02/XII/2026').slice(sebelumF4);
    cek('F4 persiapan: alih lagi ke PK2 (sudah dibuat) berisi link PK2 persis, bukan PK1',
      alihF4a.ok && waF4a.length === 1 && waF4a[0].target === '6281345678901'
      && waF4a[0].message.includes(linkAlih)
      && !waF4a[0].message.includes(linkB),
      JSON.stringify(waF4a.map(w => w.message.slice(-200))));
    const hapusPengaturan = await api(sv.base, admin.cookie, 'DELETE', '/api/admin-sprint/pengaturan');
    const panggilanSebelumF4b = mockPayload.length;
    const sebelumF4b = waUntuk('139/Lit.PB/02/XII/2026').length;
    const alihF4b = await api(sv.base, admin.cookie, 'PUT', '/api/tugas/' + tugasB.json.id,
      { pk_id: pk1.json.id, alasan_alih: 'uji F4 integrasi mati balik PK1' });
    await tungguDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis=?',
      [tugasB.json.id, 'ALIH_TUGAS'], rows => rows.length >= 4);
    await tungguDb(sandbox,
      'SELECT * FROM sprint_integrasi_log WHERE litmas_id=? AND jenis=?',
      [litmasB, 'ALIH_TUGAS'], rows => rows.length >= 4);
    await tidur(400);
    const waF4b = waUntuk('139/Lit.PB/02/XII/2026').slice(sebelumF4b);
    const sprintF4 = logSprint(litmasB).filter(x => x.jenis === 'ALIH_TUGAS');
    cek('F4 integrasi mati: alih balik ke PK1 berisi link PK1 persis (bukan link PK2 terkini), backend 0 panggilan',
      hapusPengaturan.ok && alihF4b.ok && waF4b.length === 1
      && waF4b[0].target === '6281234567890'
      && waF4b[0].message.includes(linkB)
      && !waF4b[0].message.includes(linkAlih)
      && mockPayload.length === panggilanSebelumF4b,
      JSON.stringify(waF4b.map(w => w.message.slice(-200))));
    cek('F4 integrasi mati: log sprint alih terakhir DILEWATI sudah dibuat untuk PK1',
      sprintF4.length === 4
      && sprintF4[3].pk_id === pk1.json.id
      && sprintF4[3].status === 'DILEWATI'
      && /sudah dibuat/.test(sprintF4[3].alasan || ''),
      JSON.stringify(sprintF4));
    // Pulihkan pengaturan untuk fase berikutnya (DB sandbox sama).
    const pulihPengaturan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: mockUrl, token: TOKEN_SPRINT });
    cek('F4 pengaturan integrasi dipulihkan untuk fase berikutnya',
      pulihPengaturan.ok && pulihPengaturan.json.sprint.terkonfigurasi === true);

    cek('token Fonnte + sprint tidak muncul di pesan WA mana pun',
      tangkapanWa(sandbox).every(w => !w.message.includes(TOKEN_FONNTE)
        && !w.message.includes(TOKEN_SPRINT)));
    const semuaLog = JSON.stringify([
      barisDb(sandbox, 'SELECT * FROM pengingat_log'),
      barisDb(sandbox, 'SELECT * FROM sprint_integrasi_log'),
    ]);
    cek('token tidak muncul di pengingat_log + sprint_integrasi_log',
      !semuaLog.includes(TOKEN_FONNTE) && !semuaLog.includes(TOKEN_SPRINT));
  } finally {
    keluaranServer.push(sv.keluaran());
    await sv.berhenti();
  }

  console.log('== Fase G: kirim ulang pengingat GAGAL memakai link tersimpan ==');
  mockMode = 'sukses';
  sv = await jalankanServer(sandbox, { FONNTE_MOCK_MODE: 'gagal' });
  let logGagalG, logGagalH;
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    async function buatDanTunjuk(nama, noPermintaan) {
      const klien = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
        nama, jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
      });
      const litmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
        klien_id: klien.json.id, no_permintaan: noPermintaan, pemohon: 'Lapas Uji 139',
        jenis_litmas: 'PB', tgl_permintaan: '2026-12-10',
      });
      const tugas = await api(sv.base, admin.cookie, 'POST', '/api/tugas', {
        pk_id: pk1.json.id, klien_id: klien.json.id, litmas_id: litmas.json.id, jenis_tugas: 'Litmas PB',
      });
      return { litmasId: litmas.json.id, tugasId: tugas.json.id };
    }
    const g = await buatDanTunjuk('Klien Uji 139 G', '139/Lit.PB/07/XII/2026');
    const h = await buatDanTunjuk('Klien Uji 139 H', '139/Lit.PB/08/XII/2026');
    const waG = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/07/XII/2026'));
    const waH = await tungguCapture(sandbox, w => w.message.includes('139/Lit.PB/08/XII/2026'));
    const linkG = `https://docs.google.com/document/d/mock-tugas-${g.tugasId}-pk-${pk1.json.id}/edit`;
    cek('Fonnte gagal: percobaan WA sudah berisi link draft (backend selesai dulu)',
      waG.length === 1 && waG[0].mode === 'gagal' && waG[0].message.includes(linkG)
      && waH.length === 1,
      JSON.stringify(waG.map(w => w.mode)));
    logGagalG = barisDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=?', g.tugasId)[0];
    logGagalH = barisDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=?', h.tugasId)[0];
    cek('Fonnte gagal: pengingat_log GAGAL, sprint_url tetap tersimpan',
      !!logGagalG && logGagalG.status === 'GAGAL' && !!logGagalH && logGagalH.status === 'GAGAL'
      && barisDb(sandbox, 'SELECT sprint_url FROM litmas WHERE id=?', g.litmasId)[0].sprint_url === linkG,
      JSON.stringify({ logGagalG, logGagalH }));
    var linkGSimpan = linkG;
  } finally {
    keluaranServer.push(sv.keluaran());
    await sv.berhenti();
  }
  sv = await jalankanServer(sandbox, { FONNTE_MOCK_MODE: 'sukses' });
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
    const sebelumUlang = tangkapanWa(sandbox).length;
    const ulangAdmin = await api(sv.base, admin.cookie, 'POST',
      `/api/admin-fonnte/log/${logGagalG.id}/kirim-ulang`, {});
    const waUlang = tangkapanWa(sandbox).slice(sebelumUlang);
    cek('kirim ulang Admin Fonnte: TERKIRIM + pesan memuat link tersimpan',
      ulangAdmin.ok && ulangAdmin.json.status === 'TERKIRIM'
      && waUlang.length === 1 && waUlang[0].message.includes(linkGSimpan),
      JSON.stringify({ ulangAdmin: ulangAdmin.json, jml: waUlang.length }));
    const sebelumUlang2 = tangkapanWa(sandbox).length;
    const ulangMonitoring = await api(sv.base, kasubsi.cookie, 'POST',
      `/api/pengingat/${logGagalH.id}/kirim-ulang`, {});
    const waUlang2 = tangkapanWa(sandbox).slice(sebelumUlang2);
    cek('kirim ulang Monitoring (Registrasi): TERKIRIM + pesan memuat link tersimpan persis',
      ulangMonitoring.ok && ulangMonitoring.json.status === 'TERKIRIM'
      && waUlang2.length === 1 && waUlang2[0].message.includes(
        `https://docs.google.com/document/d/mock-tugas-${logGagalH.tugas_id}-pk-${pk1.json.id}/edit`),
      JSON.stringify({ ulangMonitoring: ulangMonitoring.json, jml: waUlang2.length }));
    cek('kirim ulang memperbarui baris log yang sama (tidak menambah baris)',
      barisDb(sandbox, 'SELECT * FROM pengingat_log WHERE id=?', logGagalG.id)[0].status === 'TERKIRIM'
      && barisDb(sandbox, 'SELECT * FROM pengingat_log WHERE tugas_id=?', logGagalG.tugas_id).length === 1);
  } finally {
    keluaranServer.push(sv.keluaran());
    await sv.berhenti();
  }

  cek('token tidak muncul di respons API mana pun',
    !semuaTeksRespons.join('\n').includes(TOKEN_FONNTE)
    && !semuaTeksRespons.join('\n').includes(TOKEN_SPRINT));
  cek('token tidak muncul di log server',
    !keluaranServer.join('\n').includes(TOKEN_FONNTE)
    && !keluaranServer.join('\n').includes(TOKEN_SPRINT));
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// ---------- DB terintegrasi: angka dashboard tidak berubah ----------
console.log('== DB terintegrasi: dashboard v1.39 ==');
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji dashboard dilewati');
} else {
  const sandboxLegacy = buatSandbox(dbSumber);
  try {
    const sv = await jalankanServer(sandboxLegacy, { FONNTE_MOCK_MODE: 'sukses' });
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard terintegrasi: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} (bebas murni ${dash.klienBebasMurni}) belumAktif=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard terintegrasi tidak berubah (9.691 / 1.856 / 4.154 / BM 1.011 / 1.391 / 2.290)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856 && dash.klienBerakhir === 4154
        && dash.klienBebasMurni === 1011 && dash.klienBelumAktif === 1391
        && dash.klienLitmasSaja === 2290,
        JSON.stringify({
          total: dash.totalKlien, aktif: dash.klienAktif, berakhir: dash.klienBerakhir,
          bebasMurni: dash.klienBebasMurni, belumAktif: dash.klienBelumAktif,
          litmasSaja: dash.klienLitmasSaja,
        }));
    } finally {
      await sv.berhenti();
    }
  } finally {
    rmSync(sandboxLegacy, { recursive: true, force: true });
  }
}

mockServer.close();
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
