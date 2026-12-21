// Uji v2.31 — Kritik & Saran dari para user: semua peran kirim,
// anonim tersembunyi dari Admin tapi terlihat pengirim, lampiran
// gambar diterima/ditolak non-gambar/kelebihan, akses lampiran
// dibatasi, Admin saring/status/tanggapan + lencana Baru, peran
// lain 403, Admin TIDAK menerima email/WA masukan baru, pengirim
// menerima email+WA saat status/tanggapan berubah, tanpa
// email/WA aktif alur tetap sukses. Resend + Fonnte mock lokal,
// TIDAK ada email/WhatsApp asli.
// Jalankan dari root salinan uji: node tools/test-v231.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const requireCjs = createRequire(import.meta.url);
const emailResend = requireCjs(path.join(akar, 'lib', 'email-resend.js'));
const API_KEY_UJI = 're_uji_231_1234567890abcd';
// PNG 1x1 sah.
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/email-resend.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.32',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.59';"));
cek('definisi v2.31 di arsip sesudah v2.30, sebelum v2.32',
  arsip.indexOf('## Definisi v2.31') > arsip.indexOf('## Definisi v2.30')
  && arsip.indexOf('## Definisi v2.31') < arsip.indexOf('## Definisi v2.32'));
cek('aturan hidup AGENTS: kritik v2.31 + Admin tanpa notifikasi baru',
  agents.includes('Kritik & Saran user (v2.31, koreksi v2.32)')
  && agents.includes('Admin tidak menerima notifikasi masukan baru'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('server: endpoint kritik + badge + tanpa notifikasi Admin baru',
  srv.includes("app.post('/api/kritik-saran'")
  && srv.includes("app.get('/api/kritik-saran/saya'")
  && srv.includes("app.get('/api/kritik-saran/admin/badge'")
  && srv.includes("app.put('/api/kritik-saran/admin/:id'")
  && srv.includes("app.get('/api/kritik-saran/lampiran/:id'")
  && !srv.includes('notifikasiKritikBaru')
  && !srv.includes('KRITIK_SARAN_BARU'));
cek('UI: menu semua peran + kelola Admin + lencana + pratinjau lampiran',
  app.includes("'kritik-saran', 'Kritik & Saran'")
  && app.includes("'kelola-kritik', 'Kelola Kritik & Saran'")
  && app.includes('refreshKritikBadge')
  && app.includes('ksPilihLampiran') && app.includes('ksKompresGambar')
  && app.includes('Jangan lampirkan gambar berisi data klien'));
{
  const isi = emailResend.renderEmailKritikTanggapan({
    namaPengirim: 'PK Uji', kategori: 'Kecepatan',
    menuTerkait: 'Litmas', statusLabel: 'Ditindaklanjuti',
    tanggapan: 'Sedang kami perbaiki.',
  });
  cek('template email tanggapan ke pengirim',
    isi.subjek.includes('Ditindaklanjuti')
    && isi.teks.includes('Sedang kami perbaiki.')
    && isi.html.includes('Masukan Saya'));
}

// ---------- server sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v231-'));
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
let portBerikut = 32231 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambah = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v231', NODE_ENV: 'test', TZ: 'Asia/Jakarta',
    ...envTambah };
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
async function kirimMasukan(base, cookie, isian, lampiran = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) fd.append(k, v);
  for (const l of lampiran)
    fd.append('lampiran', new Blob([l.buf], { type: l.mime }), l.nama);
  const r = await fetch(base + '/api/kritik-saran',
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const bacaCapture = (f) => existsSync(f)
  ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))
  : [];

console.log('== Sandbox: kirim, anonim, lampiran, kelola, notifikasi ==');
const dir = buatSandbox();
const captureEmail = path.join(dir, 'capture-email.jsonl');
const captureWa = path.join(dir, 'capture-wa.jsonl');
const sv = await jalankanServer(dir, {
  RESEND_MOCK_MODE: 'sukses', RESEND_MOCK_CAPTURE_FILE: captureEmail,
  FONNTE_MOCK_MODE: 'sukses', FONNTE_MOCK_CAPTURE_FILE: captureWa,
});
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_kritik231', password: 'uji12345', nama: 'PK Kritik 231',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012231',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_kritik231', 'uji12345');
  cek('login peran uji', admin.ok && kepala.ok && pk.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET email='pk231@contoh.com', no_telp='6281234567231' WHERE id=?").run(pk.id);
  db.prepare("UPDATE users SET email='admin231@contoh.com', no_telp='6281234567000' WHERE id=?").run(admin.id);
  // Email + WA aktif supaya notifikasi tanggapan teruji mock.
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-email/pengaturan',
    { api_key: API_KEY_UJI, aktif: true });
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token',
    { token: 'token-fonnte-uji-231' });

  // Semua peran bisa kirim; anonim + lampiran gambar sah.
  const anon = await kirimMasukan(sv.base, pk.cookie,
    { kategori: 'Kecepatan', menu_terkait: 'Litmas',
      isi: 'Daftar Litmas lama terbuka di HP saya.', anonim: '1' },
    [{ buf: PNG_1PX, mime: 'image/png', nama: 'screenshot-rahasia.png' }]);
  cek('PK kirim anonim berlampiran sukses, status Baru',
    anon.ok && anon.json.masukan.status === 'BARU'
    && anon.json.masukan.anonim === true
    && anon.json.masukan.lampiran.length === 1
    && anon.json.masukan.lampiran[0].label === 'Lampiran 1'
    && !anon.teks.includes('screenshot-rahasia'),
    JSON.stringify(anon.json));
  const idAnon = anon.json.masukan.id;
  const idLampiran = anon.json.masukan.lampiran[0].id;
  const bernama = await kirimMasukan(sv.base, kepala.cookie,
    { kategori: 'Fitur', menu_terkait: 'Beranda',
      isi: 'Usul ringkasan mingguan di Beranda.', anonim: '0' });
  cek('Kepala juga bisa kirim bernama',
    bernama.ok && bernama.json.masukan.anonim === false);

  // Masukan baru: NOL notifikasi email/WA ke Admin (koreksi Fayhsa).
  await tidur(600);
  cek('masukan baru nol email + nol WA ke Admin',
    bacaCapture(captureEmail).length === 0
    && bacaCapture(captureWa).length === 0,
    JSON.stringify({ email: bacaCapture(captureEmail), wa: bacaCapture(captureWa) }));
  const badge = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge');
  cek('lencana Admin: 2 masukan Baru di aplikasi',
    badge.ok && badge.json.baru === 2, JSON.stringify(badge.json));
  cek('lencana ditolak peran lain 403',
    (await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/admin/badge')).status === 403
    && (await api(sv.base, kepala.cookie, 'GET', '/api/kritik-saran/admin/badge')).status === 403);

  // Validasi + lampiran ditolak.
  cek('kategori/menu/isi tidak valid ditolak 400',
    (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Ngawur', menu_terkait: 'Litmas', isi: 'isi cukup panjang' })).status === 400
    && (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Data', menu_terkait: 'Menu Ngawur', isi: 'isi cukup panjang' })).status === 400
    && (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Data', menu_terkait: 'Litmas', isi: 'x' })).status === 400);
  cek('lampiran non-gambar ditolak 400',
    (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Data', menu_terkait: 'Litmas', isi: 'lampiran bukan gambar' },
      [{ buf: Buffer.from('bukan gambar'), mime: 'image/png', nama: 'palsu.png' }])).status === 400
    && (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Data', menu_terkait: 'Litmas', isi: 'lampiran teks' },
      [{ buf: Buffer.from('halo'), mime: 'text/plain', nama: 'catatan.txt' }])).status === 400);
  cek('lampiran lebih dari 3 ditolak 400',
    (await kirimMasukan(sv.base, pk.cookie,
      { kategori: 'Data', menu_terkait: 'Litmas', isi: 'lampiran kebanyakan' },
      [1, 2, 3, 4].map(i => ({ buf: PNG_1PX, mime: 'image/png', nama: `s${i}.png` })))).status === 400);

  // Masukan Saya + anonim terlihat pengirim.
  const saya = await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/saya');
  cek('Masukan Saya: anonim tetap terlihat pengirim + lampiran',
    saya.ok && saya.json.rows.length === 1
    && saya.json.rows[0].id === idAnon
    && saya.json.rows[0].lampiran.length === 1);
  cek('pengirim tidak bisa edit/hapus masukan (tidak ada endpoint)',
    (await api(sv.base, pk.cookie, 'PUT', `/api/kritik-saran/${idAnon}`,
      { isi: 'diubah' })).status === 404
    && (await api(sv.base, pk.cookie, 'DELETE', `/api/kritik-saran/${idAnon}`)).status === 404);

  // Akses lampiran: pengirim + Admin boleh, peran lain 403.
  const unduh = async (cookie) => {
    const r = await fetch(`${sv.base}/api/kritik-saran/lampiran/${idLampiran}`,
      { headers: { Cookie: cookie } });
    return { status: r.status, type: r.headers.get('content-type'),
      disp: r.headers.get('content-disposition') || '' };
  };
  const lampPk = await unduh(pk.cookie);
  const lampAdmin = await unduh(admin.cookie);
  const lampKepala = await unduh(kepala.cookie);
  cek('lampiran: pengirim + Admin 200 gambar, nama mentah tidak tampil',
    lampPk.status === 200 && lampAdmin.status === 200
    && String(lampPk.type).includes('image/png')
    && !lampPk.disp.includes('screenshot-rahasia'));
  cek('lampiran: peran lain 403', lampKepala.status === 403);

  // Kelola Admin: anonim tersembunyi, saring, ringkasan.
  const kelola = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin');
  const barisAnon = (kelola.json.rows || []).find(r => r.id === idAnon) || {};
  const barisBernama = (kelola.json.rows || []).find(r => r.id === bernama.json.masukan.id) || {};
  cek('Admin: anonim tanpa nama/peran, bernama tampil',
    kelola.ok && barisAnon.anonim === true
    && barisAnon.pengirim_nama === null && barisAnon.pengirim_peran === null
    && !kelola.teks.includes('PK Kritik 231')
    && !!barisBernama.pengirim_nama,
    JSON.stringify(kelola.json.rows));
  cek('ringkasan: bulan ini 2, belum dibaca 2, kategori terbanyak ada',
    kelola.json.ringkasan.bulan_ini === 2
    && kelola.json.ringkasan.belum_dibaca === 2
    && !!kelola.json.ringkasan.kategori_terbanyak);
  const saring = await api(sv.base, admin.cookie, 'GET',
    '/api/kritik-saran/admin?kategori=Kecepatan&menu=Litmas&status=BARU');
  cek('saring kategori+menu+status tepat 1',
    saring.ok && saring.json.total === 1 && saring.json.rows[0].id === idAnon);
  cek('kelola ditolak PK + Kepala 403',
    (await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/admin')).status === 403
    && (await api(sv.base, kepala.cookie, 'GET', '/api/kritik-saran/admin')).status === 403
    && (await api(sv.base, pk.cookie, 'PUT', `/api/kritik-saran/admin/${idAnon}`,
      { status: 'SELESAI' })).status === 403);

  // v2.58 alur otomatis: buka -> Dibaca, tanggapan -> Ditindaklanjuti.
  const buka = await api(sv.base, admin.cookie, 'POST',
    `/api/kritik-saran/admin/${idAnon}/buka`, {});
  cek('Admin membuka masukan: Dibaca otomatis',
    buka.ok && buka.json.masukan.status === 'DIBACA');
  const tanggap = await api(sv.base, admin.cookie, 'PUT',
    `/api/kritik-saran/admin/${idAnon}`,
    { tanggapan: 'Sedang kami perbaiki, terima kasih.' });
  cek('Admin tanggapan: Ditindaklanjuti otomatis',
    tanggap.ok && tanggap.json.berubah === true
    && tanggap.json.masukan.status === 'DITINDAKLANJUTI'
    && tanggap.json.masukan.tanggapan.includes('kami perbaiki'));
  const capEmail = bacaCapture(captureEmail);
  const capWa = bacaCapture(captureWa);
  cek('email tanggapan hanya ke pengirim, bukan Admin',
    capEmail.length === 2 && capEmail.every(c => c.to === 'pk231@contoh.com')
    && String(capEmail[1].text).includes('Sedang kami perbaiki'),
    JSON.stringify(capEmail));
  cek('WA tanggapan hanya ke pengirim, bukan Admin',
    capWa.length === 2 && capWa.every(c => c.target === '6281234567231')
    && String(capWa[1].message).includes('Ditindaklanjuti')
    && String(capWa[1].message).includes('Sedang kami perbaiki'),
    JSON.stringify(capWa));
  const badge2 = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge');
  cek('lencana turun sesudah ditanggapi (sisa 1 Baru)',
    badge2.ok && badge2.json.baru === 1);
  const saya2 = await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/saya');
  cek('pengirim melihat status + tanggapan di Masukan Saya',
    saya2.json.rows[0].status === 'DITINDAKLANJUTI'
    && saya2.json.rows[0].tanggapan.includes('kami perbaiki'));
  // Simpan tanpa perubahan: tidak ada notifikasi ulang.
  const ulang = await api(sv.base, admin.cookie, 'PUT',
    `/api/kritik-saran/admin/${idAnon}`,
    { tanggapan: 'Sedang kami perbaiki, terima kasih.' });
  cek('simpan tanpa perubahan: nol notifikasi ulang',
    ulang.ok && ulang.json.berubah === false
    && bacaCapture(captureEmail).length === 2
    && bacaCapture(captureWa).length === 2);
  // Audit tanpa isi masukan/tanggapan.
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE '%Daftar Litmas lama%' OR detail LIKE '%Sedang kami perbaiki%'").get().c;
  const aktBocor = db.prepare(
    "SELECT COUNT(*) c FROM aktivitas WHERE detail LIKE '%Daftar Litmas lama%' OR detail LIKE '%Sedang kami perbaiki%'").get().c;
  cek('audit + aktivitas tanpa isi masukan/tanggapan',
    Number(auditBocor) === 0 && Number(aktBocor) === 0);
  cek('log email + WA tanggapan TERKIRIM tercatat',
    db.prepare("SELECT COUNT(*) c FROM email_log WHERE jenis='KRITIK_SARAN_TANGGAPAN' AND status='TERKIRIM'").get().c === 2
    && db.prepare("SELECT COUNT(*) c FROM kritik_saran_wa_log WHERE jenis='KRITIK_SARAN_TANGGAPAN' AND status='TERKIRIM'").get().c === 2);
  db.close();
} finally { await sv.berhenti(); }

console.log('== Sandbox: tanpa email/WA aktif alur tetap sukses ==');
{
  const dir2 = buatSandbox();
  const capE2 = path.join(dir2, 'capture-email.jsonl');
  const capW2 = path.join(dir2, 'capture-wa.jsonl');
  const sv2 = await jalankanServer(dir2, {
    RESEND_MOCK_MODE: 'sukses', RESEND_MOCK_CAPTURE_FILE: capE2,
    FONNTE_MOCK_MODE: 'sukses', FONNTE_MOCK_CAPTURE_FILE: capW2,
  });
  try {
    const admin = await login(sv2.base, 'admin', 'admin123');
    await api(sv2.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_kritik231b', password: 'uji12345', nama: 'PK Kritik 231B',
        peran: 'PK', seksi: 'BKD', nip: '199001012020012232',
        jabatan_fungsional: 'PK_MUDA' });
    const pk = await login(sv2.base, 'pk_kritik231b', 'uji12345');
    const db2 = new DatabaseSync(path.join(dir2, 'data', 'monalisa.db'));
    db2.prepare("UPDATE users SET email='pk231b@contoh.com', no_telp='6281234567232' WHERE id=?").run(pk.id);
    const kirim = await kirimMasukan(sv2.base, pk.cookie,
      { kategori: 'Tampilan', menu_terkait: 'Beranda',
        isi: 'Tombol Beranda kurang jelas di HP.', anonim: '0' });
    cek('kirim tanpa email/WA aktif tetap sukses', kirim.ok);
    await api(sv2.base, admin.cookie, 'POST',
      `/api/kritik-saran/admin/${kirim.json.masukan.id}/buka`, {});
    const tanggap = await api(sv2.base, admin.cookie, 'PUT',
      `/api/kritik-saran/admin/${kirim.json.masukan.id}`,
      { tanggapan: 'Sudah kami baca.' });
    cek('tanggapan tanpa email/WA aktif tetap sukses',
      tanggap.ok && tanggap.json.berubah === true);
    cek('nol kiriman mock, DILEWATI tercatat jujur',
      bacaCapture(capE2).length === 0 && bacaCapture(capW2).length === 0
      && db2.prepare("SELECT COUNT(*) c FROM email_log WHERE jenis='KRITIK_SARAN_TANGGAPAN' AND status='DILEWATI'").get().c === 2
      && db2.prepare("SELECT COUNT(*) c FROM kritik_saran_wa_log WHERE jenis='KRITIK_SARAN_TANGGAPAN' AND status='DILEWATI'").get().c === 2);
    db2.close();
  } finally { await sv2.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
