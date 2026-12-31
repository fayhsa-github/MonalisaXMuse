// v5.04 — Isian Sidang TPP tersimpan otomatis (Fayhsa
// 31 Des 2026 14:48 WIB): modal peserta belum diputuskan
// menyimpan snapshot saat dibuka + setiap isian diubah,
// tanpa tombol Simpan; sudah diputuskan tetap konfirmasi Kasi.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.06', app.includes("APP_VERSION = 'v5.06'"));
cek('modal belum diputuskan: status tersimpan otomatis + Tutup, tanpa Simpan',
  app.includes('id="itSimpanOtomatisStatus"')
  && app.includes('tutupIsianTppV504()')
  && app.includes('tersimpan otomatis</b>'));
cek('autosave saat dibuka + input/change debounce',
  app.includes('simpanOtomatisIsianTppV504();\n  }\n}')
  && app.includes("form.addEventListener('input', jadwalSimpanOtomatisIsianTppV504)")
  && app.includes("form.addEventListener('change', jadwalSimpanOtomatisIsianTppV504)"));
cek('flush simpan otomatis saat modal ditutup X/Escape',
  app.includes('flushSimpanOtomatisIsianTppV504();'));
cek('hanya-lihat bila bukan PK pemilik/Operator',
  app.includes('it.boleh_ubah_isian === 0')
  && server.includes('boleh_ubah_isian:'));
cek('server simpan_otomatis: kosong eksplisit + audit tidak banjir',
  server.includes('const simpanOtomatis = b.simpan_otomatis === true')
  && server.includes('if (!simpanOtomatis) {')
  && server.includes('tersimpan_otomatis: simpanOtomatis'));

const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v504-'));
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
const port = 35504 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v504-rahasia-sandbox-saja' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
try {
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: pw }) });
    return { ok: r.ok,
      cookie: (typeof r.headers.getSetCookie === 'function'
        ? r.headers.getSetCookie()
        : [r.headers.get('set-cookie') || ''])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let admin = await mentah('admin123');
  if (!admin.ok) admin = await mentah('admin123X1');
  if (admin.ok && admin.body.user?.must_change_password) {
    const lama = (await mentah('admin123')).ok ? 'admin123' : 'admin123X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
      body: JSON.stringify({ lama, baru: 'admin123X1' }) });
    admin = await mentah('admin123X1');
  }
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));

  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const adminId = db.prepare("SELECT id FROM users WHERE username='admin'").get().id;
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_kelamin,status,jenis_program,pekerjaan)
    VALUES ('0001/DW/XII/2026','Klien Uji V504','Dewasa','L','Aktif','PB','Wiraswasta')`)
    .run().lastInsertRowid;
  const litmasId = db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,status,
     jenis_litmas,tgl_diterima,perkara_utama,created_at)
    VALUES (?,'426/Lit.PB/08/XII/2026','Lapas Uji','2026-12-08','2026-12-16',?,
     'Antrean Sidang TPP','PB','2026-12-08','Narkotika',datetime('now','localtime'))`)
    .run(klienId, adminId).lastInsertRowid;
  const sidangId = db.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal,status,created_by)
    VALUES ('TPP-UJI-V504','2026-12-31','Terjadwal',?)`)
    .run(adminId).lastInsertRowid;
  // Peserta lama tanpa snapshot isian_json.
  const skId = db.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,jenis_usulan,asal_permohonan,keputusan)
    VALUES (?,?,?,'PB','Lapas Uji','Diajukan')`)
    .run(sidangId, litmasId, klienId).lastInsertRowid;
  db.close();

  const put = async (id, body) => {
    const r = await fetch(`${base}/api/sidang-klien/${id}/isian`,
      { method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
        body: JSON.stringify(body) });
    return { status: r.status, ok: r.ok,
      body: await r.json().catch(() => ({})) };
  };
  // Autosave saat modal dibuka: isian manual masih sebagian.
  const auto1 = await put(skId, { simpan_otomatis: true,
    jenis_daftar_tpp: 'LITMAS', isian: { nilai_rri: 'Rendah' },
    rekomendasi: 'Setuju PB', deskripsi_usulan: '', kelengkapan: 'Lengkap' });
  cek('simpan otomatis sebagian diterima 200 + penanda',
    auto1.ok && auto1.body.tersimpan_otomatis === true,
    JSON.stringify(auto1).slice(0, 300));
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'),
    { readOnly: true });
  const sk1 = db2.prepare('SELECT * FROM sidang_klien WHERE id=?').get(skId);
  const snap1 = JSON.parse(sk1.isian_json || '{}');
  cek('snapshot tersimpan: otomatis + manual menempel',
    snap1.nama_klien === 'Klien Uji V504'
    && snap1.perkara === 'Narkotika'
    && snap1.nilai_rri === 'Rendah'
    && snap1.rekomendasi === 'Setuju PB'
    && sk1.rekomendasi === 'Setuju PB'
    && !!sk1.isian_diisi_pada,
    JSON.stringify(snap1).slice(0, 300));
  const audit = db2.prepare(`SELECT COUNT(*) c FROM aktivitas
    WHERE aksi='Isian Sidang TPP diperbarui'`).get().c;
  cek('simpan otomatis tidak membanjiri audit log', audit === 0, 'audit=' + audit);
  db2.close();
  // Kosong eksplisit benar-benar mengosongkan.
  const auto2 = await put(skId, { simpan_otomatis: true,
    jenis_daftar_tpp: 'LITMAS', isian: { nilai_rri: 'Rendah' },
    rekomendasi: '', deskripsi_usulan: '', kelengkapan: '' });
  const db3 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'),
    { readOnly: true });
  const sk2 = db3.prepare('SELECT * FROM sidang_klien WHERE id=?').get(skId);
  cek('kosong eksplisit mengosongkan rekomendasi/kelengkapan',
    auto2.ok && !sk2.rekomendasi && !sk2.kelengkapan,
    JSON.stringify(sk2).slice(0, 300));
  // Sudah diputuskan: autosave tanpa konfirmasi Kasi ditolak.
  db3.close();
  const db4 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db4.prepare("UPDATE sidang_klien SET keputusan='Disetujui' WHERE id=?")
    .run(skId);
  db4.close();
  const auto3 = await put(skId, { simpan_otomatis: true,
    jenis_daftar_tpp: 'LITMAS', isian: {},
    rekomendasi: 'Ubah diam-diam', deskripsi_usulan: 'x', kelengkapan: '' });
  cek('sudah diputuskan: simpan otomatis tanpa Kasi ditolak 400',
    auto3.status === 400
    && String(auto3.body.error || '').includes('konfirmasi Kasi'),
    JSON.stringify(auto3).slice(0, 300));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++;
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
