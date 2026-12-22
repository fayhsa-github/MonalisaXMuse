// Uji v1.44 — Referensi Tindak Pidana dua lapis (keputusan Fayhsa
// 13 Des 2026): seed berversi Aktif 2026+/Historis/NONAKTIF, KUHP baru
// bolong dilengkapi, UU khusus Tier 1 pasal-level, padanan ground-truth
// (363->477, 170->262, Narkotika 114 aktif, 112 historis->609, Anak
// 81->473 ayat (4)), nama duplikat digabung, form hanya Aktif +
// historis berlabel padanan, filter tahun Litmas berjangkar noreg,
// skrip penyesuaian dry-run tanpa tulis + apply salinan idempoten,
// dashboard DB terintegrasi tidak berubah.
// Jalankan dari root salinan uji: node tools/test-v144.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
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
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const seed = JSON.parse(readFileSync('tools/seed-ref-tindak-pidana.json', 'utf8')).baris;

console.log('== Sintaks + versi + seed statis ==');
cek('node --check server.js + app.js + lib + skrip',
  nodeCheck('server.js') && nodeCheck('public/app.js')
  && nodeCheck('lib/ref-tindak-pidana.js') && nodeCheck('tools/penyesuaian-tindak-pidana.mjs'));
cek('APP_VERSION tepat satu definisi = v1.47',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('migrasi v1.44 + filter tahun noreg + autocomplete untuk_form',
  srv.includes('function migrateV144()') && srv.includes('function tahunLitmasSQL')
  && srv.includes("req.query.untuk_form === '1'") && app.includes('untuk_form=1')
  && app.includes('labelRefTindakPidana'));
const hitung = {};
for (const r of seed) { const k = `${r.dasar_hukum}/${r.status}`; hitung[k] = (hitung[k] || 0) + 1; }
console.log('  .. seed', seed.length, JSON.stringify(hitung));
cek('seed: UU khusus AKTIF berpasal Tier 1 = 82 (±80)',
  seed.filter(r => r.dasar_hukum === 'UU_KHUSUS' && r.status === 'AKTIF' && r.pasal).length === 82);
cek('seed: KUHP lama terkonversi berpadanan = 93',
  seed.filter(r => r.dasar_hukum === 'KUHP_LAMA' && r.status === 'HISTORIS' && r.padanan).length === 93);
cek('seed: bolong KUHP baru terisi (391-394,406-410,414,416-423,521,593,600-608,307)',
  ['391','392','393','394','406','407','408','409','410','414','416','417','418','419','420','421','422','423','521','593','600','601','602','603','604','605','606','607','608','307']
    .every(p => seed.some(r => r.dasar_hukum === 'KUHP_BARU' && r.pasal === p && r.status === 'AKTIF')));
{
  const kunci = seed.map(r => [r.dasar_hukum, r.undang_undang || '', r.pasal || '', r.ayat || '', r.pasal ? '' : r.perkara].join('|').toLowerCase());
  cek('seed: kunci alami unik', new Set(kunci).size === kunci.length);
}
const cariSeed = (dasar, pasal, ayat = null, uu = null) => seed.find(r => r.dasar_hukum === dasar
  && String(r.pasal || '') === String(pasal) && String(r.ayat || '') === String(ayat || '')
  && (!uu || r.undang_undang === uu));
cek('ground-truth seed 363 lama -> 477 baru',
  cariSeed('KUHP_LAMA', '363')?.padanan?.pasal === '477');
cek('ground-truth seed 170 lama -> 262 baru; 170 baru NONAKTIF',
  cariSeed('KUHP_LAMA', '170')?.padanan?.pasal === '262'
  && cariSeed('KUHP_BARU', '170')?.status === 'NONAKTIF');
cek('ground-truth seed Narkotika 114 AKTIF UU 35/2009; 112 HISTORIS -> 609; 111/127 AKTIF',
  cariSeed('UU_KHUSUS', '114', null, 'UU No. 35 Tahun 2009')?.status === 'AKTIF'
  && cariSeed('UU_KHUSUS', '112', null, 'UU No. 35 Tahun 2009')?.status === 'HISTORIS'
  && cariSeed('UU_KHUSUS', '112', null, 'UU No. 35 Tahun 2009')?.padanan?.pasal === '609'
  && cariSeed('UU_KHUSUS', '111')?.status === 'AKTIF'
  && cariSeed('UU_KHUSUS', '127')?.status === 'AKTIF');
cek('ground-truth seed Anak 81 ayat (1) HISTORIS -> 473 ayat (4); 80 AKTIF',
  cariSeed('UU_KHUSUS', '81', '1')?.padanan?.pasal === '473'
  && cariSeed('UU_KHUSUS', '81', '1')?.padanan?.ayat === '4'
  && seed.some(r => r.dasar_hukum === 'UU_KHUSUS' && r.pasal === '80' && r.status === 'AKTIF'));
cek('seed: Tipikor->603-606, TPPU->607/608, Senjata->306/307, Laka Lantas UU 22/2009',
  cariSeed('UU_KHUSUS', '2', '1')?.padanan?.pasal === '603'
  && seed.some(r => r.pasal === '5' && r.padanan?.pasal === '605')
  && seed.some(r => r.pasal === '3' && r.padanan?.pasal === '607')
  && seed.some(r => r.undang_undang?.includes('Darurat') && r.pasal === '1' && r.padanan?.pasal === '306')
  && seed.some(r => r.undang_undang?.includes('Darurat') && r.pasal === '2' && r.padanan?.pasal === '307')
  && seed.some(r => r.pasal === '310' && r.undang_undang?.includes('UU No. 22 Tahun 2009') && r.status === 'AKTIF')
  && seed.some(r => r.perkara === 'Laka Lantas' && r.undang_undang === 'UU No. 29 Tahun 2009' && r.status === 'NONAKTIF'));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v144-'));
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
  cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32144 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v144', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  // v1.47 — must_change_password ditegakkan server: akun seed wajib
  // ganti password dulu sebelum memakai API lain. Helper mengganti ke
  // password deterministik di sandbox; login ulang memakai yang baru.
  const coba = async (pw) => {
    const r = await fetch(base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }),
    });
    const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})), pw };
  };
  let hasil = await coba(password);
  if (!hasil.ok) hasil = await coba(password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: hasil.pw, baru: password + 'X1' }),
    });
    hasil.body.user.must_change_password = false;
  }
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hashBerkas = (p) => createHash('md5').update(readFileSync(p)).digest('hex');

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  const dbPath = path.join(sandbox, 'data', 'monalisa.db');
  try {
    const { DatabaseSync } = require('node:sqlite');
    {
      const db = new DatabaseSync(dbPath);
      const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
      if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci IN ('fonnte_token','apps_script_url','apps_script_token')").run();
      db.close();
    }
    let sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      cek('login Admin', admin.ok, `status=${admin.status}`);
      console.log('  .. log migrasi:', (sv.keluaran().match(/Migrasi v1\.44[^\n]*/) || ['(tidak ada — sudah idempoten?)'])[0]);

      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} bebas=${dash.klienBebasMurni} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard tidak berubah 9691/1856/4154/1391/2290',
        dash.totalKlien === 9691 && dash.klienAktif === 1856 && dash.klienBerakhir === 4154
        && dash.klienBelumAktif === 1391 && dash.klienLitmasSaja === 2290);

      // Referensi hasil migrasi di DB
      {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const q = (sql, ...a) => db.prepare(sql).all(...a);
        const perStatus = Object.fromEntries(q("SELECT dasar_hukum||'/'||status k, COUNT(*) c FROM ref_tindak_pidana GROUP BY 1").map(r => [r.k, r.c]));
        console.log('  .. ref per dasar/status', JSON.stringify(perStatus),
          'total', q('SELECT COUNT(*) c FROM ref_tindak_pidana')[0].c);
        cek('ref: tidak ada baris tanpa dasar/status/nama_baku',
          q("SELECT COUNT(*) c FROM ref_tindak_pidana WHERE dasar_hukum IS NULL OR status IS NULL OR nama_baku IS NULL")[0].c === 0);
        const pad = (dasar, pasal, ayat) => q(`SELECT p.pasal pp, p.ayat pa FROM ref_tindak_pidana r
          LEFT JOIN ref_tindak_pidana p ON p.id=r.padanan_id
          WHERE r.dasar_hukum=? AND r.pasal=? AND COALESCE(r.ayat,'')=?`, dasar, pasal, ayat || '')[0];
        cek('DB padanan 363->477, 170->262', pad('KUHP_LAMA', '363')?.pp === '477' && pad('KUHP_LAMA', '170')?.pp === '262');
        cek('DB Narkotika 114 AKTIF, 112 HISTORIS->609',
          q("SELECT status FROM ref_tindak_pidana WHERE pasal='114' AND undang_undang='UU No. 35 Tahun 2009'")[0]?.status === 'AKTIF'
          && q("SELECT status FROM ref_tindak_pidana WHERE pasal='112' AND undang_undang='UU No. 35 Tahun 2009'")[0]?.status === 'HISTORIS'
          && pad('UU_KHUSUS', '112')?.pp === '609');
        cek('DB Anak 81 ayat (1) -> 473 ayat (4)',
          pad('UU_KHUSUS', '81', '1')?.pp === '473' && pad('UU_KHUSUS', '81', '1')?.pa === '4');
        cek('DB Pengeroyokan Pasal 170 KUHP baru NONAKTIF, 262 AKTIF',
          q("SELECT status FROM ref_tindak_pidana WHERE dasar_hukum='KUHP_BARU' AND pasal='170'")[0]?.status === 'NONAKTIF'
          && q("SELECT status FROM ref_tindak_pidana WHERE dasar_hukum='KUHP_BARU' AND pasal='262'")[0]?.status === 'AKTIF');
        const dupTp = q('SELECT LOWER(TRIM(nama)) n, COUNT(*) c FROM tindak_pidana GROUP BY n HAVING c>1');
        const tpPengeroyokan = q("SELECT pasal_baru FROM tindak_pidana WHERE nama='Pengeroyokan'")[0];
        console.log('  .. tindak_pidana total', q('SELECT COUNT(*) c FROM tindak_pidana')[0].c, 'duplikat nama', dupTp.length);
        cek('tindak_pidana: 33 nama duplikat tergabung, 170->262',
          dupTp.length === 0 && tpPengeroyokan?.pasal_baru?.includes('262'));
        db.close();
      }

      // Autocomplete form: hanya AKTIF + historis pasal lama berpadanan
      const ac363 = (await api(sv.base, admin.cookie, 'GET', '/api/ref/tindak-pidana?q=363&limit=20&untuk_form=1')).json;
      cek('form q=363: historis 363 ketemu berpadanan 477, tanpa NONAKTIF',
        ac363.rows.some(r => r.pasal === '363' && r.status === 'HISTORIS' && r.padanan_pasal === '477')
        && ac363.rows.every(r => r.status !== 'NONAKTIF'),
        JSON.stringify(ac363.rows.map(r => [r.pasal, r.status, r.padanan_pasal])));
      const acNama = (await api(sv.base, admin.cookie, 'GET', '/api/ref/tindak-pidana?q=pencurian&limit=50&untuk_form=1')).json;
      cek('form q=pencurian (nama): hanya AKTIF',
        acNama.rows.length > 0 && acNama.rows.every(r => r.status === 'AKTIF'),
        JSON.stringify(acNama.rows.map(r => [r.pasal, r.status])));
      const ac114 = (await api(sv.base, admin.cookie, 'GET', '/api/ref/tindak-pidana?q=114&limit=20&untuk_form=1')).json;
      cek('form q=114: Narkotika 114 AKTIF tampil pasal-level UU khusus',
        ac114.rows.some(r => r.pasal === '114' && r.status === 'AKTIF' && r.undang_undang === 'UU No. 35 Tahun 2009'));
      const refSemua = (await api(sv.base, admin.cookie, 'GET', '/api/ref/tindak-pidana?status=HISTORIS&limit=5')).json;
      cek('menu referensi filter lapis Historis bekerja',
        refSemua.rows.length === 5 && refSemua.rows.every(r => r.status === 'HISTORIS') && refSemua.total > 100);

      // Filter tahun Litmas berjangkar noreg
      const tahunList = (await api(sv.base, admin.cookie, 'GET', '/api/litmas/tahun')).json;
      const th2025 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas?page=1&limit=5&tahun=2025&q=66/Lit.CB/08')).json;
      const th2027 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas?page=1&limit=5&tahun=2027&q=66/Lit.CB/08')).json;
      cek('filter tahun: 66/Lit.CB/08/VII/2025 masuk 2025 bukan 2027 (tgl_permintaan salah ketik 2027)',
        th2025.rows.some(r => r.no_permintaan === '66/Lit.CB/08/VII/2025')
        && !th2027.rows.some(r => r.no_permintaan === '66/Lit.CB/08/VII/2025'),
        JSON.stringify({ a: th2025.rows.map(r => r.no_permintaan), b: th2027.rows.map(r => r.no_permintaan) }));
      cek('daftar tahun Litmas terisi + tanpaTahun angka',
        tahunList.tahun.length > 0 && typeof tahunList.tanpaTahun === 'number',
        JSON.stringify(tahunList.tahun.slice(0, 3)));
      {
        // Jumlah filter tahun = hitung JS tahunLitmas dari DB salinan.
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const rows = db.prepare('SELECT no_permintaan, tgl_diterima, tgl_permintaan FROM litmas WHERE arsip_pada IS NULL').all();
        db.close();
        const tahunDari = (r) => {
          const no = String(r.no_permintaan || '').trim();
          let m = no.match(/^LIT-((?:19|20)\d{2})(?:-|$)/) || no.match(/(?:^|[/-])((?:19|20)\d{2})(?:-\d{1,4})?$/);
          if (m) return Number(m[1]);
          for (const f of ['tgl_diterima', 'tgl_permintaan']) {
            const v = String(r[f] || '').slice(0, 4);
            if (/^(19|20)\d{2}$/.test(v)) return Number(v);
          }
          return null;
        };
        const harap2026 = rows.filter(r => tahunDari(r) === 2026).length;
        const api2026 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas?page=1&limit=5&tahun=2026')).json;
        console.log(`  .. filter tahun 2026 api=${api2026.total} harap(noreg)=${harap2026}`);
        cek('filter tahun 2026 = hitung tahun noreg+fallback', api2026.total === harap2026);
      }

      // Profil 360: klien berpasal historis 363 + padanan 477
      {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const k = db.prepare(`SELECT k.id FROM klien k JOIN ref_tindak_pidana r ON r.id=k.ref_tindak_pidana_id
          WHERE r.dasar_hukum='KUHP_LAMA' AND r.pasal='363' ORDER BY k.id LIMIT 1`).get();
        db.close();
        const profil = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k.id}`)).json;
        cek('Profil 360: pasal historis 363 + padanan 477 + nama tindak pidana',
          profil.ref_tindak_pidana?.pasal === '363'
          && profil.ref_tindak_pidana?.status === 'HISTORIS'
          && profil.ref_tindak_pidana?.padanan?.pasal === '477'
          && !!profil.tindak_nama,
          JSON.stringify(profil.ref_tindak_pidana));
      }
    } finally { await sv.berhenti(); }

    // Idempoten: start kedua tidak mengubah ref/tindak_pidana lagi
    const sebelum = (() => {
      const db = new DatabaseSync(dbPath, { readOnly: true });
      const v = JSON.stringify([
        db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana').get().c,
        db.prepare('SELECT COUNT(*) c FROM tindak_pidana').get().c,
        db.prepare("SELECT COUNT(*) c FROM ref_tindak_pidana WHERE padanan_id IS NOT NULL").get().c,
      ]);
      db.close(); return v;
    })();
    sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      cek('start kedua: dashboard tetap + migrasi idempoten',
        dash.totalKlien === 9691 && dash.klienAktif === 1856 && dash.klienBerakhir === 4154);
    } finally { await sv.berhenti(); }
    {
      const db = new DatabaseSync(dbPath, { readOnly: true });
      const sesudah = JSON.stringify([
        db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana').get().c,
        db.prepare('SELECT COUNT(*) c FROM tindak_pidana').get().c,
        db.prepare("SELECT COUNT(*) c FROM ref_tindak_pidana WHERE padanan_id IS NOT NULL").get().c,
      ]);
      db.close();
      cek('start kedua: jumlah ref/tindak_pidana/padanan sama', sebelum === sesudah, `${sebelum} vs ${sesudah}`);
    }
  } finally { rmSync(sandbox, { recursive: true, force: true }); }

  // ---------- Skrip penyesuaian: dry-run + apply salinan ----------
  console.log('== Skrip penyesuaian (salinan DB terintegrasi) ==');
  const dirSkrip = mkdtempSync(path.join(tmpdir(), 'monalisa-v144-skrip-'));
  try {
    const salinan = path.join(dirSkrip, 'salinan.db');
    cpSync(dbSumber, salinan);
    const hashAwal = hashBerkas(salinan);
    const dry = JSON.parse(execFileSync('node',
      ['tools/penyesuaian-tindak-pidana.mjs', '--db', salinan, '--json'], { encoding: 'utf8' }));
    console.log('  .. dry-run kategori', JSON.stringify(dry.kategori), 'berubah', dry.baris_berubah);
    cek('dry-run tidak menulis berkas asal', hashBerkas(salinan) === hashAwal);
    cek('dry-run melaporkan kategori + koreksi 66/Lit.CB/08/VII/2025 -> 2025-07-03',
      dry.kategori.nama_kosong_diisi > 0 && dry.kategori.nama_diperbaiki > 0
      && dry.kategori.ambigu_ditahan > 0 && dry.contoh_ambigu.length > 0
      && dry.koreksi_tanggal.some(k => k.no_permintaan === '66/Lit.CB/08/VII/2025' && k.menjadi === '2025-07-03'));
    const apply1 = JSON.parse(execFileSync('node',
      ['tools/penyesuaian-tindak-pidana.mjs', '--db', salinan, '--apply', '--json'], { encoding: 'utf8' }));
    cek('apply: backup dibuat + baris diterapkan > 0',
      !!apply1.backup && existsSync(apply1.backup) && apply1.diterapkan > 0,
      JSON.stringify({ backup: apply1.backup, diterapkan: apply1.diterapkan }));
    const dry2 = JSON.parse(execFileSync('node',
      ['tools/penyesuaian-tindak-pidana.mjs', '--db', salinan, '--json'], { encoding: 'utf8' }));
    console.log('  .. sesudah apply kategori', JSON.stringify(dry2.kategori), 'berubah', dry2.baris_berubah);
    cek('apply idempoten: dry-run kedua 0 perubahan + 0 koreksi tanggal',
      dry2.baris_berubah === 0 && dry2.kategori.koreksi_tanggal_litmas === 0
      && dry2.kategori.nama_diperbaiki === 0 && dry2.kategori.nama_kosong_diisi === 0);
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(salinan, { readOnly: true });
    const lit66 = db.prepare("SELECT tgl_permintaan FROM litmas WHERE no_permintaan='66/Lit.CB/08/VII/2025'").get();
    const nama114 = db.prepare(`SELECT tp.nama, COUNT(*) c FROM klien k
      JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id WHERE k.pasal='114' GROUP BY tp.nama ORDER BY c DESC LIMIT 1`).get();
    db.close();
    cek('sesudah apply: tanggal 66 terkoreksi + pasal 114 bernama Narkotika',
      lit66.tgl_permintaan === '2025-07-03' && nama114.nama === 'Narkotika',
      JSON.stringify({ lit66, nama114 }));
  } finally { rmSync(dirSkrip, { recursive: true, force: true }); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
