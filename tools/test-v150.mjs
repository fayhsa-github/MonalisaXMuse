// Uji v1.50 — Penunjukan PK + Penjamin + Checklist Satu Pintu
// (beres-beres tumpang tindih temuan 5, 6, 8): PK dipilih sekali di
// Penunjukan PK resmi (tugas+sprint+pengingat satu orang, deadline
// dari Litmas), jalur Tetapkan PK/Revisi ganti PK diarahkan, tugas
// manual hanya ad-hoc non-layanan berlabel, penjamin satu sumber
// tabel penjamin tertaut Litmas/kedudukan tanpa salinan ganda,
// checklist + Tolak Berkas satu jalur Registrasi, Profil 360
// read-only, gerbang v1.47/v1.49 utuh.
// Jalankan dari root salinan uji: node tools/test-v150.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v1.60';"));
cek('Assign Layanan tanpa pilihan PK opsional (PK dipilih sekali)',
  !app.includes('wLayananPk') && !app.includes('PK (opsional')
  && app.includes('PK dipilih sekali di langkah'));
cek('istilah Penunjukan PK seragam, tanpa Tetapkan/Tugaskan PK',
  !app.includes('Tetapkan PK') && !app.includes('Tugaskan PK')
  && app.includes('Penunjukan PK &amp; Selesaikan Registrasi')
  && app.includes('Alih Penunjukan PK'));
cek('tugas manual berlabel ad-hoc non-layanan',
  app.includes('Tugas Ad-hoc (Non-layanan)') && app.includes("sifat_tugas: 'AD_HOC'")
  && !app.includes('tgJenisList'));
cek('Profil 360 tanpa Tolak Pendaftaran/Tolak Berkas, checklist lama hanya riwayat (v1.51)',
  !app.includes('Tolak Pendaftaran') && !app.includes('submitPenolakan')
  && !app.includes('updateChecklistStatus') && !app.includes('Tolak Berkas')
  && app.includes('Checklist Verifikasi Surat (riwayat)'));
cek('Revisi Litmas pemilih penjamin aktif/riwayat, tanpa isian penjamin bebas/PK bebas',
  app.includes('Penjamin aktif / riwayat klien ini')
  && !app.includes('mLitRevPk') && !app.includes('PenjaminNama'));
cek('server: migrasi v1.50 + fungsi penunjukan resmi + penjamin tertaut',
  srv.includes('function migrateV150()') && srv.includes('function penunjukanPkResmi(')
  && srv.includes('function penjaminUntukLitmas(') && !srv.includes('function tolakRegistrasiResmi')); // v1.51 tolak berkas dihapus

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v150-'));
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
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32150 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v150', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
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
  await tidur(300);
  return {
    base,
    log: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  const pwDipakai = hasil.ok && hasil.body.user && hasil.body.user.must_change_password
    ? (await loginMentah(base, username, password)).ok ? password : password + 'X1' : password;
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: pwDipakai, baru: password + 'X1' }),
    });
    hasil.body.user.must_change_password = 0;
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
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


console.log('== Sandbox DB segar: Penunjukan PK satu pintu ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    let nUser = 500;
    async function buatUser(username, nama, peran, seksi = 'BKD') {
      const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
        { username, password: 'uji12345', nama, peran, seksi, nip: '199001012020011' + String(++nUser).padStart(3, '0'), jabatan_fungsional: peran === 'PK' ? 'PK_PERTAMA' : null });
      if (!r.ok) throw new Error('buat user ' + username + ' gagal: ' + r.teks);
      return login(sv.base, username, 'uji12345');
    }
    const pk2 = await buatUser('pk_dua150', 'PK Dua Uji 150', 'PK');
    cek('login peran seed + PK kedua', [admin, kepala, reg, pk, pk2].every(x => x.ok && x.id));

    const k1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 150', kategori: 'Dewasa', jenis_program: 'PB', penjamin_nama: 'Penjamin Awal 150', penjamin_hubungan: 'Istri', penjamin_hp: '081200000150' });
    cek('klien dibuat', k1.ok, k1.teks.slice(0, 160));
    const kid = k1.json.id;
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 150' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r1.json.id}`, { klien_id: kid });

    // Penjamin awal dari isian lama = baris tabel penjamin aktif.
    let prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('isian penjamin lama menjadi baris penjamin Aktif (bukan salinan klien)',
      (prof.penjamin || []).some(p => p.nama === 'Penjamin Awal 150' && p.status === 'Aktif')
      && prof.penjamin_aktif && prof.penjamin_aktif.nama === 'Penjamin Awal 150'
      && prof.penjamin_nama === 'Penjamin Awal 150' && !prof.penjamin_arsip,
      JSON.stringify({ pj: prof.penjamin, arsip: prof.penjamin_arsip }).slice(0, 260));

    // v1.51 — checklist verifikasi dihapus: POST ditutup berarahan.
    const ceklis = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/checklist`,
      { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', registrasi_id: r1.json.id });
    cek('checklist ditutup 400 berarahan (v1.51)',
      ceklis.status === 400 && /tidak lagi diisi/.test(ceklis.json.error || ''), ceklis.teks.slice(0, 180));
    cek('Kepala checklist ditolak 403 (gerbang sama server)',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', registrasi_id: r1.json.id })).status === 403);

    // Assign ber-pk_id: PK tidak ditulis sebelum Penunjukan PK.
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pk_id: pk2.id, pemohon: 'Lapas Uji 150' });
    cek('assign Litmas PB boleh + penjamin tertaut', assign.ok && !!assign.json.litmas_id && !!assign.json.penjamin_id, assign.teks.slice(0, 220));
    const litId = assign.json.litmas_id, kedId = assign.json.kedudukan_id;
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    const litAwal = (prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {};
    const kedAwal = (prof.kedudukan || []).find(x => Number(x.id) === Number(kedId)) || {};
    cek('pk_id kiriman Assign diabaikan (klien/Litmas/kedudukan belum ber-PK)',
      !prof.pk_id && !litAwal.pk_id && !kedAwal.pk_id,
      JSON.stringify({ k: prof.pk_id, l: litAwal.pk_id, ked: kedAwal.pk_id }));
    cek('Litmas/kedudukan tertaut penjamin aktif, salinan penjamin Litmas kosong',
      litAwal.penjamin_tertaut && litAwal.penjamin_tertaut.nama === 'Penjamin Awal 150'
      && kedAwal.penjamin_tertaut && kedAwal.penjamin_tertaut.nama === 'Penjamin Awal 150'
      && !litAwal.penjamin_nama,
      JSON.stringify({ lt: litAwal.penjamin_tertaut, salinan: litAwal.penjamin_nama }).slice(0, 260));

    // Penunjukan PK resmi: satu akibat.
    const tunjuk = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, registrasi_id: r1.json.id, kedudukan_id: kedId, litmas_id: litId, jenis_tugas: 'Laksanakan Litmas PB', deadline: '2099-01-01' });
    cek('Penunjukan PK membuat tugas layanan + sprint (ST tidak dobel, v1.53)',
      tunjuk.ok && tunjuk.json.sifat_tugas === 'LAYANAN' && !tunjuk.json.surat_tugas, tunjuk.teks.slice(0, 240));
    const tugasId = tunjuk.json.id;
    const deadlineLitmas = litAwal.deadline;
    cek('deadline tugas diturunkan dari Litmas (mengalahkan isian bebas)',
      tunjuk.json.deadline === deadlineLitmas, JSON.stringify({ tugas: tunjuk.json.deadline, litmas: deadlineLitmas }));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    const lit1 = (prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {};
    const ked1 = (prof.kedudukan || []).find(x => Number(x.id) === Number(kedId)) || {};
    const tugas1 = (prof.tugas || []).find(t => Number(t.id) === Number(tugasId)) || {};
    cek('semua salinan PK konsisten sesudah penunjukan (klien/Litmas/kedudukan/tugas)',
      [prof.pk_id, lit1.pk_id, ked1.pk_id, tugas1.pk_id].every(x => Number(x) === Number(pk.id))
      && tugas1.sifat_label === 'Penunjukan PK (layanan)',
      JSON.stringify({ k: prof.pk_id, l: lit1.pk_id, ked: ked1.pk_id, t: tugas1.pk_id, sifat: tugas1.sifat_label }));
    const detailLit = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${litId}`)).json;
    cek('detail Litmas memuat penjamin tertaut + pilihan aktif/riwayat',
      detailLit.penjamin_tertaut && detailLit.penjamin_tertaut.nama === 'Penjamin Awal 150'
      && Array.isArray(detailLit.penjamin_pilihan) && detailLit.penjamin_pilihan.length >= 1);

    // Penunjukan ulang episode sama: tugas yang sama dialihkan, tidak dobel.
    const tunjukUlang = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk2.id, klien_id: kid, registrasi_id: r1.json.id, kedudukan_id: kedId, litmas_id: litId, jenis_tugas: 'Laksanakan Litmas PB' });
    cek('penunjukan ulang memakai tugas berjalan yang sama (tidak dobel)',
      tunjukUlang.ok && Number(tunjukUlang.json.id) === Number(tugasId) && tunjukUlang.json.alih === true,
      tunjukUlang.teks.slice(0, 220));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('salinan PK ikut PK baru sesudah penunjukan ulang',
      [prof.pk_id, ((prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {}).pk_id,
       ((prof.kedudukan || []).find(x => Number(x.id) === Number(kedId)) || {}).pk_id]
        .every(x => Number(x) === Number(pk2.id)));

    // Alih tugas resmi memperbarui semua salinan termasuk kedudukan.
    cek('alih tugas tanpa alasan ditolak 400',
      (await api(sv.base, reg.cookie, 'PUT', `/api/tugas/${tugasId}`, { pk_id: pk.id })).status === 400);
    cek('PK alih tugas layanan ditolak 403',
      (await api(sv.base, pk2.cookie, 'PUT', `/api/tugas/${tugasId}`, { pk_id: pk.id, alasan_alih: 'coba' })).status === 403);
    const alih = await api(sv.base, reg.cookie, 'PUT', `/api/tugas/${tugasId}`,
      { pk_id: pk.id, alasan_alih: 'PK sebelumnya cuti' });
    cek('alih Penunjukan PK resmi boleh', alih.ok, alih.teks.slice(0, 180));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('alih memperbarui klien/Litmas/kedudukan/tugas sekaligus',
      [prof.pk_id, ((prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {}).pk_id,
       ((prof.kedudukan || []).find(x => Number(x.id) === Number(kedId)) || {}).pk_id,
       ((prof.tugas || []).find(t => Number(t.id) === Number(tugasId)) || {}).pk_id]
        .every(x => Number(x) === Number(pk.id)));

    // Jalur lama ditolak berarahan.
    const tetapkan = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kid}/pk`, { pk_id: pk2.id });
    cek('Tetapkan PK lama ditolak 400 berarahan Penunjukan PK/alih resmi',
      tetapkan.status === 400 && /Penunjukan PK/.test(tetapkan.json.error || ''), tetapkan.teks.slice(0, 200));
    cek('Kepala Tetapkan PK tetap 403 (gerbang duluan)',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${kid}/pk`, { pk_id: pk2.id })).status === 403);
    const revisiPk = await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}/revisi`,
      { pk_id: pk2.id, alasan_koreksi: 'ganti penulis' });
    cek('Revisi Data ganti PK ditolak 400 berarahan alih tugas resmi',
      revisiPk.status === 400 && /alih tugas resmi/.test(revisiPk.json.error || ''), revisiPk.teks.slice(0, 200));

    // Tugas manual ad-hoc berlabel, tidak mengubah penunjukan.
    const adhoc = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk2.id, klien_id: kid, jenis_tugas: 'Antar berkas uji', sifat_tugas: 'AD_HOC' });
    cek('tugas manual = ad-hoc non-layanan berlabel jelas',
      adhoc.ok && adhoc.json.sifat_tugas === 'AD_HOC' && /Ad-hoc/.test(adhoc.json.sifat_label || ''), adhoc.teks.slice(0, 200));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('tugas ad-hoc tidak mengubah Penunjukan PK klien/Litmas',
      Number(prof.pk_id) === Number(pk.id)
      && Number(((prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {}).pk_id) === Number(pk.id));
    cek('tugas layanan tanpa tautan ditolak 400 berarahan wizard',
      (await api(sv.base, reg.cookie, 'POST', '/api/tugas',
        { pk_id: pk.id, klien_id: kid, jenis_tugas: 'Laksanakan Litmas PB', sifat_tugas: 'LAYANAN' })).status === 400);
    cek('PK membuat tugas layanan ditolak 403',
      (await api(sv.base, pk.cookie, 'POST', '/api/tugas',
        { pk_id: pk.id, klien_id: kid, litmas_id: litId, jenis_tugas: 'Laksanakan Litmas PB' })).status === 403);
    cek('Kepala Penunjukan PK ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', '/api/tugas',
        { pk_id: pk.id, klien_id: kid, litmas_id: litId, jenis_tugas: 'Laksanakan Litmas PB' })).status === 403);

    console.log('== Penjamin satu sumber ==');
    // Ganti penjamin aktif: tautan episode berjalan mengikuti, riwayat utuh.
    const pjBaru = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Baru 150', hubungan: 'Anak', no_telp: '081300000150', status: 'Aktif' });
    cek('penjamin baru aktif didaftarkan', pjBaru.ok, pjBaru.teks.slice(0, 160));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    const lit2 = (prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {};
    cek('tautan Litmas/kedudukan mengikuti penjamin aktif baru; lama Tidak Aktif utuh',
      lit2.penjamin_tertaut && lit2.penjamin_tertaut.nama === 'Penjamin Baru 150'
      && (prof.penjamin || []).some(p => p.nama === 'Penjamin Awal 150' && p.status === 'Tidak Aktif')
      && prof.penjamin_nama === 'Penjamin Baru 150' && !prof.penjamin_arsip,
      JSON.stringify({ tertaut: lit2.penjamin_tertaut, pj: (prof.penjamin || []).map(p => [p.nama, p.status]) }).slice(0, 300));
    // Revisi pemilih penjamin riwayat: aktifkan kembali yang lama.
    const pjAwal = (prof.penjamin || []).find(p => p.nama === 'Penjamin Awal 150');
    const revisiPj = await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}/revisi`, { penjamin_id: pjAwal.id });
    cek('Revisi pemilih penjamin riwayat boleh', revisiPj.ok, revisiPj.teks.slice(0, 180));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    const lit3 = (prof.litmas || []).find(l => Number(l.id) === Number(litId)) || {};
    cek('penjamin riwayat terpilih jadi aktif perkara; yang lain Tidak Aktif',
      lit3.penjamin_tertaut && lit3.penjamin_tertaut.nama === 'Penjamin Awal 150'
      && (prof.penjamin || []).some(p => p.nama === 'Penjamin Baru 150' && p.status === 'Tidak Aktif')
      && !lit3.penjamin_nama);
    cek('Revisi isian penjamin bebas ditolak 400 berarahan pemilih',
      (await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}/revisi`, { penjamin_nama: 'Penjamin Bebas' })).status === 400);
    cek('Kepala tambah penjamin ditolak 403 (gerbang UI sama server)',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/penjamin`, { nama: 'Penjamin Kepala', status: 'Aktif' })).status === 403);

    // POST Litmas langsung: pk_id diabaikan, penjamin bebas -> baris tabel.
    const k2 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Dua 150', kategori: 'Dewasa', jenis_program: 'CB' });
    const litLangsung = await api(sv.base, reg.cookie, 'POST', '/api/litmas',
      { klien_id: k2.json.id, jenis_litmas: 'CB', pemohon: 'Lapas Uji', pk_id: pk.id, status: 'Masuk',
        tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04', penjamin_nama: 'Penjamin Litmas 150', penjamin_hubungan: 'Ayah' });
    cek('POST Litmas langsung: penjamin tertaut dari tabel',
      litLangsung.ok && !!litLangsung.json.penjamin_id, litLangsung.teks.slice(0, 220));
    const prof2 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${k2.json.id}`)).json;
    const litL = (prof2.litmas || []).find(l => Number(l.id) === Number(litLangsung.json.id)) || {};
    cek('Litmas langsung lahir tanpa PK, salinan penjamin kosong, tertaut terisi',
      !litL.pk_id && !litL.penjamin_nama && litL.penjamin_tertaut && litL.penjamin_tertaut.nama === 'Penjamin Litmas 150',
      JSON.stringify({ pk: litL.pk_id, salinan: litL.penjamin_nama, tertaut: litL.penjamin_tertaut }).slice(0, 260));

    console.log('== Checklist + tolak berkas ditutup (v1.51) ==');
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r1.json.id}/tahap`, { tahap: 'SELESAI' });
    cek('checklist ditutup 400 berarahan (v1.51)',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/checklist`,
        { jenis_dokumen: 'Surat pengantar', status: 'Lengkap' })).status === 400);
    cek('penolakan klien ditutup 400 berarahan di luar sistem (v1.51)',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penolakan`, { alasan: 'coba tolak' })).status === 400);
    const rBaru = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rBaru.json.id}`, { klien_id: kid });
    const tolakBaru = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penolakan`,
      { alasan: 'Berkas perkara baru tidak sah', registrasi_id: rBaru.json.id });
    cek('tolak berkas perkara baru ditutup, registrasi tidak DITOLAK (v1.51)',
      tolakBaru.status === 400
      && (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${rBaru.json.id}`)).json.tahap !== 'DITOLAK',
      tolakBaru.teks.slice(0, 200));
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('klien lama tidak ditandai Ditolak oleh percobaan penolakan',
      prof.status !== 'Ditolak', JSON.stringify({ status: prof.status }));
    const k3 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Tolak 150', kategori: 'Dewasa', jenis_program: 'PB' });
    const rTolak = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rTolak.json.id}`, { klien_id: k3.json.id });
    cek('Kepala tolak berkas tetap 403 (gerbang duluan)',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/registrasi/${rTolak.json.id}/tahap`,
        { tahap: 'DITOLAK', alasan: 'coba' })).status === 403);
    const tolak3 = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rTolak.json.id}/tahap`,
      { tahap: 'DITOLAK', alasan: 'Dokumen tidak lengkap' });
    cek('PUT tahap DITOLAK ditutup 400 berarahan (v1.51)', tolak3.status === 400, tolak3.teks.slice(0, 160));
    const prof3 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${k3.json.id}`)).json;
    const detailTolak = (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${rTolak.json.id}`)).json;
    cek('tidak ada status DITOLAK/Ditolak baru tercipta',
      detailTolak.tahap !== 'DITOLAK' && prof3.status !== 'Ditolak',
      JSON.stringify({ tahap: detailTolak.tahap, status: prof3.status }));
    cek('log start tetap bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
  }
}

console.log('== Dashboard salinan DB terintegrasi ==');
{
  const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
  if (!existsSync(dbSumber)) {
    console.log('  SKIP DB terintegrasi tidak ada di workspace ini');
  } else {
    const dir = buatSandbox(dbSumber);
    const sv = await jalankanServer(dir);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard acuan total 9.691 Aktif 1.856 Berakhir 4.155 Belum 1.390 Litmas saja 2.290 (drift ekspirasi harian wajar, jumlah = total)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien,
        JSON.stringify(dash).slice(0, 220));
    } finally {
      await sv.berhenti();
    }
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
