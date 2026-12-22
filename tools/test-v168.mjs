// Uji v1.68 — Dropdown Seragam Berisi (Fayhsa 15 Des 2026 21:06 WIB):
// Pekerjaan/Pendidikan wizard+penjamin berisi list referensi, semua
// dropdown satu gaya, bisa diketik, nilai lama tidak hilang.
// Jalankan dari root salinan uji: node tools/test-v168.mjs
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v1.68 di AGENTS.md sebelum Sebelum push, akar tercatat',
  agents.indexOf('## Definisi v1.68') >= 0
  && agents.indexOf('## Definisi v1.68') < agents.indexOf('## Sebelum push')
  && agents.includes('Dropdown Seragam Berisi')
  && agents.includes('datalist native di HP'));

console.log('== Statis: komponen saran + referensi paralel + list satu sumber ==');
cek('dropdown saran menggantikan datalist native semua input[list]',
  app.includes('function jadikanDropdownSaran')
  && app.includes("document.querySelectorAll('input[list]').forEach(jadikanDropdownSaran)")
  && app.includes("inp.removeAttribute('list')")
  && app.includes('ddSaranRender') && app.includes('segarkanDropdownSaran'));
cek('panel saran membaca daftar ulang + memuat referensi bila kosong',
  app.includes('function ddSaranOpsi') && app.includes('pastikanRefForm().then'));
cek('referensi paralel satu janji + retry kunci gagal (bukan berurutan)',
  app.includes('async function muatRefFormSekali')
  && app.includes('await Promise.all(tugas)')
  && app.includes('_refFormGagal')
  && !app.includes("for (const t of ['provinsi'"));
cek('wizard menunggu referensi sebelum dirender',
  /renderRegWizard[\s\S]{0,200}await pastikanRefForm\(\)/.test(app));
cek('Pekerjaan/Pendidikan wizard + penjamin + Hubungan/Kelurahan saran referensi',
  app.includes('id="wPekerjaan" placeholder="Pilih / ketik pekerjaan" list="dl-pekerjaan"')
  && app.includes('id="wPendidikan" placeholder="Pilih / ketik pendidikan" list="dl-pendidikan"')
  && app.includes('list="dl-pendidikan"') && app.includes('list="dl-pekerjaan"')
  && app.includes('list="dl-hubungan"') && app.includes('list="dl-kelurahan"')
  && app.includes("pastikanDatalist('dl-pekerjaan'") && app.includes("pastikanDatalist('dl-pendidikan'"));
cek('agama satu sumber wizard/penjamin/ubah data + nilai lama terpilih',
  (app.match(/AGAMA_LIST/g) || []).length >= 3
  && app.includes("${agamaOptions(v.agama || '')}") // v1.82 form Data Klien satu sumber (baru + ubah)
  && app.includes('${agamaOptions(v.agama')
  && app.includes("'select-agama'")
  && !app.includes('<option>Islam</option><option>Kristen</option>'));
cek('ubah data pekerjaan/pendidikan/hubungan/pemohon dropdown saran',
  app.includes("'saran:dl-pekerjaan'") && app.includes("'saran:dl-pendidikan'")
  && app.includes("'saran:dl-hubungan'") && app.includes("'saran:dl-upt-aph'"));
cek('opt/opsiNamaRef nilai lama di luar daftar tetap terpilih',
  app.includes('function opsiNamaRef') && app.includes('tidak ada di daftar (referensi berubah'));
cek('searchable >=8 dipertahankan + panel ke atas + catatan jumlah',
  app.includes('sel.options.length < 8')
  && app.includes('function ddAturArah') && css.includes('.ss-wrap.ke-atas .ss-list')
  && app.includes('ketik untuk menyaring'));
cek('CSS v1.68 wadah terbuka di atas kartu/modal, target sentuh HP',
  css.includes('v1.68 — Dropdown Seragam Berisi') && css.includes('z-index:95')
  && css.includes('.dd-saran-input'));
cek('server ref-form tidak terpotong 500 lagi',
  srv.includes('LIMIT 5000') && !srv.includes('LIMIT 500)'));
cek('Pasal satu field + Asal Lapas/Rutan khusus + tahapan pidana berlabel',
  app.includes('function pasalTindakFieldHTML') && app.includes('Pasal &amp; tindak pidana')
  && !app.includes('id="wTindak"') && !app.includes('wPerkaraUtama') && !app.includes('id="wUu"')
  && app.includes("pastikanDatalist('dl-lapas-rutan'") && app.includes('list="dl-lapas-rutan"')
  && app.includes('function tahapanPidanaHTML')
  && app.includes("'Mulai Ditahan'") && app.includes("'1/3 Masa Pidana'")
  && app.includes("'1/2 Masa Pidana'") && app.includes('2/3 Masa Pidana (manual dari surat Lapas)')
  && app.includes("'Ekspirasi (tanggal akhir)'")
  && !app.includes('<label>Tanggal mulai</label><input id="wMulai"'));
cek('server backfill ref + perkara_utama tidak ditimpa ubah perkara',
  srv.includes('function migrateV168') && srv.includes('teks perkara lama utuh')
  && srv.includes('perkara_utama lama tidak pernah ditimpa'));
cek('wizard tiga langkah, penunjukan PK di Assign, dokumen usulan wajib UI',
  app.includes("REG_WIZ_STEPS = ['Data Klien', 'Penjamin', 'Assign Layanan + Penunjukan PK']")
  && !app.includes('regWizStep4HTML') && !app.includes('regWizNext3')
  && app.includes('id="wDokumenUsulan"') && app.includes('Dokumen usulan wajib dilampirkan'));
cek('tab wizard bebas + penjamin wajib klien UI',
  app.includes('function regWizSimpanDraft') && app.includes('bebas diklik')
  && app.includes('Pilih atau daftarkan klien dulu di tab Data Klien')
  && app.includes('Tidak Aktif (riwayat)'));
cek('field perkara/program hanya di Assign, tidak dobel di Data Klien (Fayhsa 21:40)',
  app.includes('function perkaraLayananHTML') && app.includes("perkaraLayananHTML('wLayanan'")
  && app.includes("perkaraLayananHTML('uAssign'")
  && !app.includes('id="wProgram"') && !app.includes('id="wLamaPidana"')
  && !app.includes('id="wPerkaraLain"') && !app.includes('id="wPasal"')
  && !app.includes('id="wAsal"') && !app.includes('id="wVonis"')
  && !app.includes('id="wNoPutusan"') && !app.includes('id="wDenda"')
  && !app.includes("tahapanPidanaHTML('w'") && !app.includes('regWizProgramHint')
  && app.includes('diisi sekali di Assign Layanan'));
cek('Assign tanpa field dobel: Pemohon satu, asal permintaan tidak dobel, surat sekali',
  !app.includes('wLayananPemohon') && !app.includes('Pemohon Litmas')
  && !app.includes('wLayananAsalPermintaan')
  && (app.match(/id="wLayananNoSuratPermintaan"/g) || []).length === 1
  && (app.match(/id="wLayananNoSuratPelimpahan"/g) || []).length === 1
  && (app.match(/id="wPemohon"/g) || []).length === 1
  && (app.match(/id="wLayananTglEkspirasi"/g) || []).length === 1
  && app.includes('(otomatis dari jenis layanan)'));
cek('prefill perkara klien lama + server simpan perkara assign satu tempat',
  app.includes('function perkaraDariKlien') && app.includes('f.perkaraKlienId')
  && srv.includes('function simpanPerkaraKlien')
  && srv.includes('program menyusul di Assign Layanan'));
cek('tanpa detail internal baru di UI (placeholder jujur saja)',
  app.includes('daftar belum termuat, muat ulang halaman')
  && !app.includes('dl-pekerjaan belum'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v168-'));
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
let portBerikut = 32968 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v168', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  return { base, async berhenti() {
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
const jumlah = (d) => Array.isArray(d) ? d.length : ((d && d.rows) || []).length;

console.log('== Sandbox: ref-form berisi untuk PK + Registrasi ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login Registrasi + PK', reg.ok && pk.ok);
  for (const [nama, siapa] of [['Registrasi', reg], ['PK', pk]]) {
    const pend = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/pendidikan');
    const pek = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/pekerjaan');
    const hub = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/hubungan');
    const upt = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/upt-aph');
    const pen = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/penerbit-dasar-hukum');
    cek(`${nama}: pendidikan 42 + pekerjaan 130 berisi`,
      pend.ok && jumlah(pend.json) === 42 && pek.ok && jumlah(pek.json) === 130,
      `pend=${jumlah(pend.json)} pek=${jumlah(pek.json)}`);
    cek(`${nama}: hubungan + penerbit berisi`,
      hub.ok && jumlah(hub.json) === 33 && pen.ok && jumlah(pen.json) >= 9,
      `hub=${jumlah(hub.json)} pen=${jumlah(pen.json)}`);
    cek(`${nama}: UPT/APH utuh 649 (tidak terpotong 500)`,
      upt.ok && jumlah(upt.json) === 649 && upt.json.total === 649,
      `upt=${jumlah(upt.json)} total=${upt.json && upt.json.total}`);
    for (const kunci of ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'jenis_program', 'mitra', 'jenis_litmas', 'jenis-litmas', 'tindak-pidana']) {
      const r = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/' + kunci);
      cek(`${nama}: ref-form/${kunci} 200`, r.ok, `status=${r.status}`);
    }
    const kel = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/kelurahan');
    const kec = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/kecamatan');
    cek(`${nama}: wilayah kelurahan+kecamatan berisi`,
      jumlah(kel.json) > 0 && jumlah(kec.json) > 0,
      `kel=${jumlah(kel.json)} kec=${jumlah(kec.json)}`);
  }
  const refMenuPk = await api(sv.base, pk.cookie, 'GET', '/api/ref/pendidikan');
  cek('menu Referensi tetap tertutup PK (403), jalur form saja yang terbuka',
    refMenuPk.status === 403, `status=${refMenuPk.status}`);
  const cariPek = await api(sv.base, pk.cookie, 'GET', '/api/ref-form/pekerjaan?q=buruh');
  cek('cari pekerjaan di referensi menemukan baris',
    cariPek.ok && jumlah(cariPek.json) > 0, `n=${jumlah(cariPek.json)}`);
  // Satu field perkara + tahapan pidana + data lama utuh
  const buatKlien = async (body) => {
    const r = await fetch(sv.base + '/api/klien', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: reg.cookie },
      body: JSON.stringify(body) });
    return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
  };
  const ref362 = await api(sv.base, reg.cookie, 'GET', '/api/ref-form/tindak-pidana?q=362&limit=20&untuk_form=1');
  const baris362 = (ref362.json.rows || []).find(r => String(r.pasal) === '362');
  cek('referensi pasal 362 ketemu untuk satu field', !!baris362, JSON.stringify(ref362.json).slice(0, 160));
  const kBaru = await buatKlien({ nama: 'Klien Satu Field 168', kategori: 'Dewasa', jenis_program: 'PB',
    pasal: 'Pasal 362 (' + (baris362.undang_undang || 'KUHP') + ')', ref_tindak_pidana_id: baris362.id,
    asal: 'Rutan Kelas I Jakarta Pusat',
    tgl_mulai_ditahan: '2024-01-10', tgl_sepertiga: '2025-01-10', tgl_setengah: '2025-07-10',
    tgl_duapertiga: '2026-01-10', tgl_ekspirasi: '2027-01-10', tgl_akhir: '2027-01-10' });
  cek('klien satu field pasal + tahapan tersimpan', kBaru.ok && !!kBaru.json.id, JSON.stringify(kBaru.json).slice(0, 200));
  let det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kBaru.json.id);
  const kedBaru = (det.json.kedudukan || [])[0] || {};
  cek('tahapan pidana lengkap di kedudukan + ekspirasi = tgl_akhir',
    kedBaru.tgl_mulai_ditahan === '2024-01-10' && kedBaru.tgl_sepertiga === '2025-01-10'
    && kedBaru.tgl_setengah === '2025-07-10' && kedBaru.tgl_duapertiga === '2026-01-10'
    && kedBaru.tgl_ekspirasi === '2027-01-10' && det.json.tgl_akhir === '2027-01-10',
    JSON.stringify(kedBaru).slice(0, 240));
  cek('UU turunan referensi terisi dari satu field', !!det.json.uu, det.json.uu);
  // data lama perkara_utama: tanam lewat API gaya lama, lalu ubah perkara satu field
  const kLama = await buatKlien({ nama: 'Klien Perkara Lama 168', kategori: 'Dewasa', jenis_program: 'PB',
    pasal: '362', uu: 'KUHP', perkara_utama: 'Pencurian dengan pemberatan jo. Pasal 363 (data lama)' });
  cek('klien gaya lama (pasal+uu+perkara_utama) diterima', kLama.ok && !!kLama.json.id);
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kLama.json.id);
  cek('perkara_utama lama tampil utuh + ref tertaut',
    det.json.perkara_utama === 'Pencurian dengan pemberatan jo. Pasal 363 (data lama)'
    && !!det.json.ref_tindak_pidana_id, JSON.stringify({ pu: det.json.perkara_utama, ref: det.json.ref_tindak_pidana_id }));
  const ubah = await fetch(sv.base + '/api/klien/' + kLama.json.id + '/perkara', { method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: reg.cookie },
    body: JSON.stringify({ pasal: 'Pasal 362 (' + (baris362.undang_undang || 'KUHP') + ')', ref_tindak_pidana_id: baris362.id }) });
  cek('ubah data perkara satu field diterima', ubah.ok, 'status=' + ubah.status);
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kLama.json.id);
  cek('sesudah ubah satu field perkara_utama lama tetap utuh',
    det.json.perkara_utama === 'Pencurian dengan pemberatan jo. Pasal 363 (data lama)');
  // Dokumen usulan wajib assign baru + penunjukan satu langkah (server)
  const assignTanpa = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kBaru.json.id + '/layanan',
    { jenis_layanan: 'Litmas PB', program: 'PB', tgl_mulai: '2026-12-15', pemohon: 'Lapas Kelas I Cipinang' });
  cek('assign baru tanpa dokumen usulan ditolak pesan jelas',
    assignTanpa.status === 400 && /Dokumen usulan wajib/.test(assignTanpa.json.error || ''),
    JSON.stringify(assignTanpa.json).slice(0, 160));
  const fdSalah = new FormData();
  fdSalah.append('file', new Blob(['teks'], { type: 'text/plain' }), 'usulan.txt');
  const upSalah = await fetch(sv.base + '/api/klien/' + kBaru.json.id + '/dokumen-usulan',
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fdSalah });
  cek('dokumen usulan format salah ditolak', !upSalah.ok, 'status=' + upSalah.status);
  const fdUsulan = new FormData();
  fdUsulan.append('file', new Blob(['%PDF-1.4 usulan'], { type: 'application/pdf' }), 'usulan-pendampingan.pdf');
  const upUsulan = await fetch(sv.base + '/api/klien/' + kBaru.json.id + '/dokumen-usulan',
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fdUsulan });
  const upUsulanJson = await upUsulan.json().catch(() => ({}));
  cek('unggah dokumen usulan satu pintu', upUsulan.ok && !!upUsulanJson.id, JSON.stringify(upUsulanJson).slice(0, 140));
  const assignDengan = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kBaru.json.id + '/layanan',
    { jenis_layanan: 'Litmas PB', program: 'PB', tgl_mulai: '2026-12-15',
      pemohon: 'Lapas Kelas I Cipinang', dokumen_usulan_id: upUsulanJson.id });
  cek('assign dengan dokumen usulan diterima + tertaut episode',
    assignDengan.ok && assignDengan.json.dokumen_usulan_id === upUsulanJson.id && !!assignDengan.json.kedudukan_id,
    JSON.stringify(assignDengan.json).slice(0, 200));
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kBaru.json.id);
  cek('dokumen usulan tampil di dokumen klien + per episode',
    (det.json.dokumen || []).some(d => d.id === upUsulanJson.id && d.jenis === 'Dokumen Usulan')
    && (det.json.dokumen_usulan_per_kedudukan || []).some(d => d.id === upUsulanJson.id
      && Number(d.kedudukan_id) === Number(assignDengan.json.kedudukan_id)));
  const assignUlangDok = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kBaru.json.id + '/layanan',
    { jenis_layanan: 'Litmas CB', program: 'CB', tgl_mulai: '2026-12-16',
      pemohon: 'Lapas Kelas I Cipinang', dokumen_usulan_id: upUsulanJson.id });
  cek('satu dokumen usulan tidak dipakai dua episode',
    assignUlangDok.status === 400 && /sudah tertaut episode/.test(assignUlangDok.json.error || ''),
    JSON.stringify(assignUlangDok.json).slice(0, 160));
  // v1.68 penyesuaian: klien baru tanpa program (Data Klien identitas
  // saja), perkara lengkap di Assign tersimpan satu tempat.
  const kTanpaProgram = await buatKlien({ nama: 'Klien Tanpa Program 168', kategori: 'Dewasa' });
  cek('klien baru tanpa jenis program diterima (program di Assign)',
    kTanpaProgram.ok && !!kTanpaProgram.json.id, JSON.stringify(kTanpaProgram.json).slice(0, 160));
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kTanpaProgram.json.id);
  cek('klien tanpa program belum punya kedudukan bayangan',
    !det.json.jenis_program && (det.json.kedudukan || []).length === 0,
    JSON.stringify({ jp: det.json.jenis_program, ked: (det.json.kedudukan || []).length }));
  const fdUsulan2 = new FormData();
  fdUsulan2.append('file', new Blob(['%PDF-1.4 usulan'], { type: 'application/pdf' }), 'usulan-perkara.pdf');
  const up2 = await fetch(sv.base + '/api/klien/' + kTanpaProgram.json.id + '/dokumen-usulan',
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fdUsulan2 });
  const up2Json = await up2.json().catch(() => ({}));
  const assignPerkara = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kTanpaProgram.json.id + '/layanan',
    { jenis_layanan: 'Litmas PB', program: 'PB', tgl_mulai: '2026-12-15', pemohon: 'Lapas Kelas I Cipinang',
      dokumen_usulan_id: up2Json.id, lama_pidana: '3 tahun', perkara_lain: 1,
      perkara_lain_rincian: 'Perkara lain berjalan', status_perkara_tambahan: 'Berjalan',
      perkara_tambahan_1: 'Perkara tambahan satu', pasal: 'Pasal 362 (' + (baris362.undang_undang || 'KUHP') + ')',
      ref_tindak_pidana_id: baris362.id, asal: 'Lapas Kelas I Cipinang', vonis: '3 tahun',
      no_putusan: '123/Pid.B/2024/PN Jkt', tgl_putusan: '2024-06-01',
      no_register_lapas_rutan: 'REG-LP-168', denda: 'Rp5.000.000', subsider_pidana: '3 bulan',
      uang_pengganti: 'Rp10.000.000', subsider_uang_pengganti: '6 bulan',
      tgl_mulai_ditahan: '2024-01-10', tgl_sepertiga: '2025-01-10', tgl_setengah: '2025-07-10',
      tgl_duapertiga: '2026-01-10', tgl_ekspirasi: '2027-01-10' });
  cek('assign dengan field perkara lengkap diterima', assignPerkara.ok,
    JSON.stringify(assignPerkara.json).slice(0, 200));
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kTanpaProgram.json.id);
  const kedPerkara = (det.json.kedudukan || []).find(x => Number(x.id) === Number(assignPerkara.json.kedudukan_id)) || {};
  cek('perkara Assign tersimpan di klien + program + tahapan kedudukan',
    det.json.jenis_program === 'PB' && det.json.lama_pidana === '3 tahun'
    && Number(det.json.perkara_lain) === 1 && det.json.perkara_tambahan_1 === 'Perkara tambahan satu'
    && det.json.asal === 'Lapas Kelas I Cipinang' && det.json.vonis === '3 tahun'
    && det.json.no_putusan === '123/Pid.B/2024/PN Jkt' && det.json.tgl_putusan === '2024-06-01'
    && det.json.no_register_lapas_rutan === 'REG-LP-168' && det.json.denda === 'Rp5.000.000'
    && det.json.subsider_pidana === '3 bulan' && det.json.uang_pengganti === 'Rp10.000.000'
    && det.json.subsider_uang_pengganti === '6 bulan' && !!det.json.uu
    && det.json.tgl_akhir === '2027-01-10'
    && kedPerkara.tgl_duapertiga === '2026-01-10' && kedPerkara.tgl_ekspirasi === '2027-01-10',
    JSON.stringify(det.json).slice(0, 300));
  const litPerkara = (det.json.litmas || []).find(l => Number(l.id) === Number(assignPerkara.json.litmas_id)) || {};
  cek('Litmas hasil assign membawa pasal + UU turunan satu field',
    !!litPerkara.pasal && !!litPerkara.uu, JSON.stringify(litPerkara).slice(0, 200));
  // assign layanan lain tanpa kunci perkara: data lama tidak hilang
  const fdUsulan3 = new FormData();
  fdUsulan3.append('file', new Blob(['%PDF-1.4 usulan'], { type: 'application/pdf' }), 'usulan-kedua.pdf');
  const up3 = await fetch(sv.base + '/api/klien/' + kTanpaProgram.json.id + '/dokumen-usulan',
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fdUsulan3 });
  const up3Json = await up3.json().catch(() => ({}));
  const assignKedua = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kTanpaProgram.json.id + '/layanan',
    { jenis_layanan: 'Pendampingan Kepolisian', program: 'PENDAMPINGAN', tgl_mulai: '2026-12-16',
      pemohon: 'Polres Jakarta Barat', dokumen_usulan_id: up3Json.id });
  det = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kTanpaProgram.json.id);
  cek('assign berikutnya tanpa field perkara tidak menghapus data lama',
    assignKedua.ok && det.json.lama_pidana === '3 tahun' && det.json.no_putusan === '123/Pid.B/2024/PN Jkt'
    && det.json.asal === 'Lapas Kelas I Cipinang',
    JSON.stringify({ ok: assignKedua.ok, lama: det.json.lama_pidana }).slice(0, 200));
  // Penjamin wajib klien + satu aktif
  const pjTanpaKlien = await api(sv.base, reg.cookie, 'POST', '/api/klien/0/penjamin',
    { nama: 'Penjamin Tanpa Klien', hubungan: 'Istri' });
  cek('penjamin tanpa klien sah ditolak pesan jelas',
    pjTanpaKlien.status === 400 && /Pilih atau daftarkan klien dulu/.test(pjTanpaKlien.json.error || ''),
    JSON.stringify(pjTanpaKlien.json).slice(0, 160));
  const pj1 = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kBaru.json.id + '/penjamin',
    { nama: 'Penjamin Pertama 168', hubungan: 'Istri' });
  const pj2 = await api(sv.base, reg.cookie, 'POST', '/api/klien/' + kBaru.json.id + '/penjamin',
    { nama: 'Penjamin Kedua 168', hubungan: 'Anak' });
  cek('tambah penjamin kedua diterima', pj1.ok && pj2.ok);
  let daftarPj = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kBaru.json.id + '/penjamin');
  let aktifPj = (daftarPj.json || []).filter(x => x.status === 'Aktif');
  cek('satu penjamin aktif, lama jadi riwayat tidak dihapus',
    aktifPj.length === 1 && aktifPj[0].id === pj2.json.id
    && (daftarPj.json || []).some(x => x.id === pj1.json.id && x.status === 'Tidak Aktif'),
    JSON.stringify(daftarPj.json).slice(0, 220));
  const pjPakaiLama = await api(sv.base, reg.cookie, 'PUT',
    '/api/klien/' + kBaru.json.id + '/penjamin/' + pj1.json.id, { status: 'Aktif' });
  daftarPj = await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kBaru.json.id + '/penjamin');
  aktifPj = (daftarPj.json || []).filter(x => x.status === 'Aktif');
  cek('pilih penjamin lama: aktif berganti, tetap satu aktif',
    pjPakaiLama.ok && aktifPj.length === 1 && aktifPj[0].id === pj1.json.id
    && (daftarPj.json || []).some(x => x.id === pj2.json.id && x.status === 'Tidak Aktif'));
  // backfill: kosongkan ref langsung di DB sandbox, restart, ref kembali + teks utuh
  const { DatabaseSync: Database } = await import('node:sqlite');
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const dbUji = new Database(dbPath);
  dbUji.prepare('UPDATE klien SET ref_tindak_pidana_id=NULL WHERE id=?').run(kLama.json.id);
  dbUji.close();
  await sv.berhenti();
  const sv2 = await jalankanServer(dir);
  try {
    const reg2 = await login(sv2.base, 'kasubsi_reg', 'reg123');
    const det2 = await api(sv2.base, reg2.cookie, 'GET', '/api/klien/' + kLama.json.id);
    cek('backfill v1.68 menautkan ref dari pasal lama, teks lama utuh',
      !!det2.json.ref_tindak_pidana_id
      && det2.json.perkara_utama === 'Pencurian dengan pemberatan jo. Pasal 363 (data lama)',
      JSON.stringify({ ref: det2.json.ref_tindak_pidana_id, pu: det2.json.perkara_utama }));
  } finally { await sv2.berhenti(); }
} finally {
  await sv.berhenti().catch(() => {});
}

console.log(`\nHasil v1.68: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
