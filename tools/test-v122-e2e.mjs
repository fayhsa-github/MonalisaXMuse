// Uji e2e v1.22 (Fase 2) — DB fresh di http://localhost:3101
// Jalankan: node tools/test-v122-e2e.mjs   (server harus sudah jalan)
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
const BASE = process.env.BASE || 'http://localhost:3101';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
class Klien {
  constructor() { this.cookie = ''; }
  async login(username, password) {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('login gagal ' + username + ': ' + (t.error || r.status));
    this.cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    this.user = t.user;
    return t.user;
  }
  async req(method, path, body, raw) {
    const h = { Cookie: this.cookie };
    let b;
    if (raw) { b = raw; }
    else if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b); }
  put(p, b) { return this.req('PUT', p, b); }
}
const admin = new Klien();
const kepala = new Klien();
const kasi = new Klien();
const reg = new Klien(); // Kasubsi Registrasi BKD
const fayhsa = new Klien(); // PK BKD
const pkAnak = new Klien(); // PK BKA (PK lain — tidak boleh melihat penunjukan fayhsa)
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
async function main() {
  await admin.login('admin', 'admin123');
  await kepala.login('kepala', 'kepala123');
  await kasi.login('kasi_bkd', 'kasi123');
  await reg.login('kasubsi_reg', 'reg123');
  await fayhsa.login('fayhsa', 'fayhsa123');
  await pkAnak.login('pk_anak', 'pk123');
  console.log('== 0. Login + referensi penerbit ==');
  const ref = await admin.get('/api/ref/penerbit-dasar-hukum');
  cek('GET /api/ref/penerbit-dasar-hukum 200 + 9 baris', ref.ok && Array.isArray(ref.body.rows) && ref.body.rows.length === 9, JSON.stringify(ref.body).slice(0, 200));
  cek('nilai awal memuat Ditjenpas + PN Jakarta Barat', ref.ok && ref.body.rows.some(x => x.nama === 'Ditjenpas') && ref.body.rows.some(x => x.nama === 'PN Jakarta Barat'));

  console.log('== 1. Klien SIDANG (bukan aktif) + Litmas ==');
  const ck = await admin.post('/api/klien', { nama: 'UJI V122 SATU', kategori: 'Dewasa', jenis_program: 'SIDANG', tgl_lahir: '1990-01-01' });
  cek('POST /api/klien 200', ck.ok, JSON.stringify(ck.body));
  const K = ck.body.id;
  const d0 = await admin.get('/api/dashboard');
  // DB fresh berisi 3 klien contoh dari seed (2 aktif definisi baru) — catat
  // baseline dan uji DELTA-nya, bukan angka absolut.
  const baseA = d0.body.klienAktif, baseB = d0.body.klienBerakhir, baseT = d0.body.totalKlien;
  const baseJalan = d0.body.litmasJalan;
  cek('dashboard baseline: total 4 (3 contoh seed + 1 uji), aktif 2, berakhir 2, terverifikasi 0', d0.ok && baseT === 4 && baseA === 2 && baseB === 2 && d0.body.klienAktifTerverifikasi === 0, JSON.stringify({ t: baseT, a: baseA, b: baseB, v: d0.body.klienAktifTerverifikasi }));
  const kl = await admin.get('/api/klien/' + K);
  cek('Profil 360: keaktifan belum_aktif (hanya SIDANG/AJUDIKASI, belum pernah dibimbing), kedudukan SIDANG tahap turunan AJUDIKASI', kl.ok && kl.body.keaktifan === 'belum_aktif' && kl.body.kedudukan[0].tahap_turunan === 'AJUDIKASI', JSON.stringify(kl.body.kedudukan && kl.body.kedudukan[0]));
  const cl = await admin.post('/api/litmas', { klien_id: K, jenis_litmas: 'SIDANG', no_permintaan: 'LIT-UJI-001', pemohon: 'PN Jakarta Barat', tgl_permintaan: '2026-12-11' });
  cek('POST /api/litmas 200', cl.ok, JSON.stringify(cl.body));
  const L = cl.body.id;
  // Klarifikasi 08:27 WIB — Litmas 2026 (Masuk) DIANGGAP SELESAI:
  // tidak dihitung berjalan; tampil dengan status_tampilan 'Selesai'.
  const dLalu = await admin.get('/api/dashboard');
  cek('Litmas lalu: litmasJalan TIDAK bertambah (tetap baseline)', dLalu.ok && dLalu.body.litmasJalan === baseJalan, JSON.stringify({ j: dLalu.body.litmasJalan, b: baseJalan }));
  const dl0 = await admin.get('/api/litmas/' + L);
  cek('Litmas 2026: dianggap_selesai 1 + status_tampilan Selesai (status baris tetap Masuk)', dl0.ok && dl0.body.dianggap_selesai === 1 && dl0.body.status_tampilan === 'Selesai' && dl0.body.status === 'Masuk', JSON.stringify({ d: dl0.body.dianggap_selesai, st: dl0.body.status_tampilan, s: dl0.body.status }));
  const alurAwal = await admin.get('/api/alur?limit=100');
  const alurLit = (alurAwal.body.rows || alurAwal.body).find(a => a.litmas_id === L);
  cek('alur Litmas dibuat (tahap PELAKSANAAN)', !!alurLit && alurLit.tahap === 'PELAKSANAAN', JSON.stringify(alurLit));

  console.log('== 2. Litmas Selesai ditulis + Anev LAYAK_SIDANG ==');
  const pl = await admin.put('/api/litmas/' + L, { status: 'Selesai' });
  cek('PUT litmas status Selesai 200', pl.ok, JSON.stringify(pl.body));
  const dl = await admin.get('/api/litmas/' + L);
  cek('litmas detail: terkirim_srikandi 0 (Selesai ditulis != terkirim)', dl.ok && dl.body.terkirim_srikandi === 0 && dl.body.finalisasi_status === null, JSON.stringify({ t: dl.body.terkirim_srikandi, f: dl.body.finalisasi_status }));
  const assign = await admin.post(`/api/litmas/${L}/anev/assign`, { pemeriksa_id: kepala.user.id });
  cek('anev assign ke kepala 200', assign.ok, JSON.stringify(assign.body));
  const anev = await kepala.post(`/api/litmas/${L}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang' });
  cek('anev LAYAK_SIDANG 200', anev.ok, JSON.stringify(anev.body));

  console.log('== 3. Sidang TPP + keputusan ==');
  const cs = await admin.post('/api/sidang', { tanggal: '2026-12-11', tempat: 'Ruang TPP', ketua: 'Kepala Bapas' });
  cek('POST /api/sidang 200', cs.ok, JSON.stringify(cs.body));
  const S = cs.body.id;
  const csk = await admin.post(`/api/sidang/${S}/klien`, { litmas_id: L });
  cek('POST sidang/klien 200', csk.ok, JSON.stringify(csk.body));
  const SK = csk.body.id;
  const kep = await admin.put('/api/sidang-klien/' + SK, { keputusan: 'Disetujui', tindak_lanjut: 'Program Aktif' });
  cek('PUT sidang-klien Disetujui 200', kep.ok, JSON.stringify(kep.body));

  console.log('== 4. Q6: kirim sebelum sidang Selesai DITOLAK; sidang Selesai TANPA kirim ==');
  const kirimDini = await kepala.put(`/api/sidang/${S}/finalisasi`, { status: 'DIKIRIM_SRIKANDI' });
  cek('PUT finalisasi DIKIRIM sebelum sidang Selesai -> 400', kirimDini.status === 400, JSON.stringify(kirimDini.body));
  const sidSelesai = await admin.put('/api/sidang/' + S, { status: 'Selesai' });
  cek('PUT sidang Selesai TANPA finalisasi -> 200 (Q6)', sidSelesai.ok, JSON.stringify(sidSelesai.body));
  const kirim = await kepala.put(`/api/sidang/${S}/finalisasi`, { status: 'DIKIRIM_SRIKANDI', tgl_kirim_srikandi: '2026-12-11' });
  cek('PUT finalisasi DIKIRIM setelah sidang Selesai -> 200', kirim.ok, JSON.stringify(kirim.body));
  const dl2 = await admin.get('/api/litmas/' + L);
  cek('litmas detail setelah kirim: terkirim_srikandi 1 + tgl kirim', dl2.ok && dl2.body.terkirim_srikandi === 1 && dl2.body.tgl_kirim_srikandi === '2026-12-11' && dl2.body.finalisasi_status === 'DIKIRIM_SRIKANDI', JSON.stringify({ t: dl2.body.terkirim_srikandi, d: dl2.body.tgl_kirim_srikandi, f: dl2.body.finalisasi_status }));
  const alurAkhir = await admin.get('/api/alur?limit=100');
  const alurLit2 = (alurAkhir.body.rows || alurAkhir.body).find(a => a.litmas_id === L);
  cek('alur Litmas SELESAI di titik kirim (bukan di finalisasi SELESAI)', !!alurLit2 && alurLit2.tahap === 'SELESAI' && alurLit2.status === 'SELESAI', JSON.stringify(alurLit2));

  console.log('== 5. Upload PDF + finalisasi SELESAI (jembatan) ==');
  const fd = new FormData();
  fd.append('file', new Blob([PDF], { type: 'application/pdf' }), 'laporan-tpp.pdf');
  const up = await kepala.req('POST', `/api/sidang/${S}/finalisasi/upload`, undefined, fd);
  cek('upload PDF 200 + boleh_registrasi false (belum SELESAI)', up.ok && up.body.boleh_registrasi === false, JSON.stringify(up.body).slice(0, 300));
  const finSelesai = await kepala.put(`/api/sidang/${S}/finalisasi`, { status: 'SELESAI', nomor_surat_keluar: 'B-100/PAS.5-UM.01.01/2026', perihal: 'Laporan Hasil Sidang TPP' });
  cek('PUT finalisasi SELESAI 200', finSelesai.ok, JSON.stringify(finSelesai.body));
  const finGet = await kepala.get(`/api/sidang/${S}/finalisasi`);
  const F = finGet.body.finalisasi && finGet.body.finalisasi.id;
  cek('finalisasi SELESAI + boleh_registrasi true + ada id', finGet.ok && finGet.body.finalisasi.status === 'SELESAI' && finGet.body.finalisasi.boleh_registrasi === true && !!F, JSON.stringify(finGet.body.finalisasi));
  const alurAkhir2 = await admin.get('/api/alur?limit=100');
  const alurLit3 = (alurAkhir2.body.rows || alurAkhir2.body).find(a => a.litmas_id === L);
  cek('alur Litmas TETAP SELESAI setelah finalisasi SELESAI (tidak berubah)', !!alurLit3 && alurLit3.status === 'SELESAI');

  console.log('== 6. Negatif registrasi B1 ==');
  const rNoDh = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: F, pemohon: 'Lapas Cipinang' });
  cek('registrasi SK_PB tanpa dasar hukum -> 400', rNoDh.status === 400, JSON.stringify(rNoDh.body));
  const rBadPb = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: F, dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'PAS-1/2026', dasar_hukum_tanggal: '2026-12-10', dasar_hukum_penerbit: 'Bukan Penerbit' });
  cek('registrasi penerbit di luar referensi -> 400', rBadPb.status === 400, JSON.stringify(rBadPb.body));
  const rBadFin = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: 99999, dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'PAS-1/2026', dasar_hukum_tanggal: '2026-12-10', dasar_hukum_penerbit: 'Ditjenpas' });
  cek('registrasi finalisasi_id tidak ada -> 400', rBadFin.status === 400, JSON.stringify(rBadFin.body));

  console.log('== 7. Registrasi B1 + layanan Pembimbingan ==');
  const rB1 = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: F, pemohon: 'Lapas Kelas I Cipinang', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'PAS-1234.PK.05.09 Tahun 2026', dasar_hukum_tanggal: '2026-12-10', dasar_hukum_penerbit: 'Ditjenpas' });
  cek('POST registrasi B1 200', rB1.ok, JSON.stringify(rB1.body));
  const R = rB1.body.id;
  const rDupe = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: F, dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'PAS-9999/2026', dasar_hukum_tanggal: '2026-12-10', dasar_hukum_penerbit: 'Ditjenpas' });
  cek('registrasi B1 kedua dari finalisasi sama -> 400', rDupe.status === 400, JSON.stringify(rDupe.body));
  const bind = await admin.put('/api/registrasi/' + R, { klien_id: K });
  cek('PUT registrasi ikat klien 200', bind.ok, JSON.stringify(bind.body));
  const mon1 = await admin.get('/api/monitoring');
  cek('Monitoring: endpoint 200 + alur B terlihat (perTahap USULAN_MASUK >= 1)', mon1.ok && (mon1.body.perTahap || []).some(x => x.tahap === 'USULAN_MASUK' && x.jumlah >= 1), JSON.stringify(mon1.body.perTahap));
  const alurB = (await admin.get('/api/alur?limit=100')).body;
  const barisB = (alurB.rows || alurB).find(a => a.registrasi_id === R);
  cek('baris alur B ada (dari POST registrasi, dipakai ulang — bukan duplikat)', !!barisB && barisB.litmas_id === null, JSON.stringify(barisB));
  const th1 = await admin.put(`/api/registrasi/${R}/tahap`, { tahap: 'TERDAFTAR' });
  cek('tahap registrasi TERDAFTAR 200', th1.ok, JSON.stringify(th1.body));
  const alurB2All = await admin.get('/api/alur?limit=100');
  const barisB2 = (alurB2All.body.rows || alurB2All.body).find(a => a.registrasi_id === R);
  cek('alur B maju ke REGISTRASI + klien terikat', !!barisB2 && barisB2.tahap === 'REGISTRASI' && Number(barisB2.klien_id) === K, JSON.stringify(barisB2));
  const th2 = await admin.put(`/api/registrasi/${R}/tahap`, { tahap: 'SELESAI' });
  cek('tahap registrasi SELESAI 200', th2.ok, JSON.stringify(th2.body));
  const lay = await admin.post(`/api/klien/${K}/layanan`, { jenis_layanan: 'Pembimbingan', program: 'PB', registrasi_id: R, tgl_mulai: '2026-12-11' });
  cek('POST layanan Pembimbingan dari registrasi B1 200', lay.ok, JSON.stringify(lay.body));
  const regGet = await admin.get('/api/registrasi/' + R);
  cek('registrasi.kedudukan_id terisi oleh layanan', regGet.ok && regGet.body.kedudukan_id === lay.body.kedudukan_id, JSON.stringify({ rk: regGet.body.kedudukan_id, lk: lay.body.kedudukan_id }));
  const barisB3 = ((await admin.get('/api/alur?limit=100')).body.rows || []).find(a => a.registrasi_id === R);
  cek('alur B membawa kedudukan_id', !!barisB3 && Number(barisB3.kedudukan_id) === lay.body.kedudukan_id, JSON.stringify(barisB3));

  console.log('== 8. Klien jadi Aktif + Profil 360 ==');
  const d1 = await admin.get('/api/dashboard');
  cek('dashboard: klienAktif baseline+1, berakhir baseline-1, terverifikasi 1', d1.ok && d1.body.klienAktif === baseA + 1 && d1.body.klienBerakhir === baseB - 1 && d1.body.klienAktifTerverifikasi === 1, JSON.stringify({ a: d1.body.klienAktif, b: d1.body.klienBerakhir, v: d1.body.klienAktifTerverifikasi }));
  const kl2 = await admin.get('/api/klien/' + K);
  const kedPB = (kl2.body.kedudukan || []).find(x => x.program === 'PB');
  cek('Profil 360: keaktifan aktif', kl2.ok && kl2.body.keaktifan === 'aktif', kl2.body.keaktifan);
  cek('kedudukan PB: tahap turunan PASCA + is_aktif_baru 1', !!kedPB && kedPB.tahap_turunan === 'PASCA_AJUDIKASI' && kedPB.is_aktif_baru === 1, JSON.stringify(kedPB));
  cek('kedudukan PB: dasar hukum dari registrasi tertaut tampil', !!kedPB && kedPB.dasar_hukum_nomor === 'PAS-1234.PK.05.09 Tahun 2026' && kedPB.dasar_hukum_penerbit === 'Ditjenpas' && kedPB.registrasi_terkait && kedPB.registrasi_terkait.finalisasi_id === F, JSON.stringify(kedPB && kedPB.registrasi_terkait));
  const lit360 = (kl2.body.litmas || []).find(x => x.id === L);
  cek('Litmas di Profil 360: terkirim + tombol jembatan tertutup (sudah diregistrasi)', !!lit360 && lit360.terkirim_srikandi === 1 && lit360.registrasi_b1_id === R, JSON.stringify(lit360));
  cek('TANPA label peralihan di mana pun (dashboard/klien/detail)', !JSON.stringify(d1.body).includes('Menunggu registrasi') && !JSON.stringify(kl2.body).includes('label_peralihan') && !JSON.stringify(kl2.body).includes('menungguRegistrasi'));
  const kf = await admin.get('/api/klien?keaktifan=aktif');
  cek('GET /api/klien?keaktifan=aktif memuat K + field keaktifan/kedudukan_aktif', kf.ok && (kf.body.rows || kf.body).some(x => x.id === K && x.keaktifan === 'aktif' && x.kedudukan_aktif && x.kedudukan_aktif.program === 'PB'), JSON.stringify((kf.body.rows || kf.body).map(x => x.id)));
  const kf2 = await admin.get('/api/klien?keaktifan=berakhir');
  cek('GET /api/klien?keaktifan=berakhir TIDAK memuat K (masih aktif)', kf2.ok && !(kf2.body.rows || kf2.body).some(x => x.id === K));
  const kf3 = await admin.get('/api/klien?keaktifan=belum_aktif');
  cek('GET /api/klien?keaktifan=belum_aktif TIDAK memuat K (sudah aktif)', kf3.ok && !(kf3.body.rows || kf3.body).some(x => x.id === K));
  const peta = await admin.get('/api/peta-sebaran');
  cek('peta: aktif baseline+1 (definisi baru)', peta.ok && peta.body.aktif === baseA + 1, JSON.stringify({ a: peta.body.aktif, t: peta.body.total }));
  const lap = await admin.get('/api/laporan');
  cek('laporan: klienAktif baseline+1, klienBerakhir baseline-1', lap.ok && lap.body.klienAktif === baseA + 1 && lap.body.klienBerakhir === baseB - 1, JSON.stringify({ a: lap.body.klienAktif, b: lap.body.klienBerakhir }));

  console.log('== 9. Negatif tahap manual + Q7 + pengakhiran ==');
  const ck2 = await admin.post('/api/klien', { nama: 'UJI V122 DUA', kategori: 'Dewasa', jenis_program: 'DIVERSI', tgl_lahir: '2000-05-05' });
  const K2 = ck2.body.id;
  // Klarifikasi 08:27 WIB — Litmas 2027 + Litmas tanpa tgl_permintaan
  // DIHITUNG berjalan (bukan "lalu"); tanpa tahun = menurut statusnya.
  const cl27 = await admin.post('/api/litmas', { klien_id: K2, jenis_litmas: 'DIVERSI', no_permintaan: 'LIT-UJI-002', pemohon: 'PN Jakarta Barat', tgl_permintaan: '2027-01-05' });
  const clNt = await admin.post('/api/litmas', { klien_id: K2, jenis_litmas: 'SIDANG', no_permintaan: 'LIT-UJI-003', pemohon: 'PN Jakarta Barat' });
  cek('POST Litmas 2027 + tanpa tgl_permintaan 200', cl27.ok && clNt.ok, JSON.stringify({ a: cl27.body, b: clNt.body }));
  const dJalan2 = await admin.get('/api/dashboard');
  cek('Litmas 2027 + tanpa tahun: litmasJalan baseline+2', dJalan2.ok && dJalan2.body.litmasJalan === baseJalan + 2, JSON.stringify({ j: dJalan2.body.litmasJalan, b: baseJalan }));
  const dl27 = await admin.get('/api/litmas/' + cl27.body.id);
  cek('Litmas 2027: dianggap_selesai 0 + status_tampilan Masuk', dl27.ok && dl27.body.dianggap_selesai === 0 && dl27.body.status_tampilan === 'Masuk', JSON.stringify({ d: dl27.body.dianggap_selesai, st: dl27.body.status_tampilan }));
  const dlNt = await admin.get('/api/litmas/' + clNt.body.id);
  cek('Litmas tanpa tgl_permintaan: dianggap_selesai 0 + status_tampilan Masuk', dlNt.ok && dlNt.body.dianggap_selesai === 0 && dlNt.body.status_tampilan === 'Masuk', JSON.stringify({ d: dlNt.body.dianggap_selesai, st: dlNt.body.status_tampilan }));
  const kfBa = await admin.get('/api/klien?keaktifan=belum_aktif');
  cek('filter belum_aktif memuat K2 (DIVERSI, belum pernah dibimbing)', kfBa.ok && (kfBa.body.rows || kfBa.body).some(x => x.id === K2));
  const kfBr = await admin.get('/api/klien?keaktifan=berakhir');
  cek('filter berakhir TIDAK memuat K2 (belum pernah dibimbing, bukan berakhir)', kfBr.ok && !(kfBr.body.rows || kfBr.body).some(x => x.id === K2));
  const kedNeg = await admin.post(`/api/klien/${K2}/kedudukan`, { program: 'PB', tahap: 'PRA_AJUDIKASI', jenis: 'Pembimbingan', tgl_mulai: '2026-12-11' });
  cek('POST kedudukan tahap PRA dikirim + program PB -> tahap_turunan PASCA (diabaikan)', kedNeg.ok && kedNeg.body.tahap_turunan === 'PASCA_AJUDIKASI', JSON.stringify(kedNeg.body));
  const layNeg = await admin.post(`/api/klien/${K2}/layanan`, { tahap: 'PRA_AJUDIKASI', jenis_layanan: 'Pembimbingan', program: 'CB' });
  cek('POST layanan tahap PRA dikirim -> tetap jalan (tahap dari jenis layanan)', layNeg.ok, JSON.stringify(layNeg.body));
  const d2 = await admin.get('/api/dashboard');
  cek('dashboard: klienAktif baseline+2 (K + K2)', d2.ok && d2.body.klienAktif === baseA + 2, JSON.stringify({ a: d2.body.klienAktif }));
  const kedK2 = (await admin.get('/api/klien/' + K2)).body.kedudukan.find(x => x.status === 'Aktif');
  const putKed = await admin.put(`/api/klien/${K2}/kedudukan/${kedK2.id}`, { tgl_akhir: '2026-12-10' });
  cek('PUT kedudukan tgl_akhir kemarin 200', putKed.ok, JSON.stringify(putKed.body));
  const klK2 = await admin.get('/api/klien/' + K2);
  cek('Q7: tgl_akhir lewat -> keaktifan berakhir TANPA pengakhiran (pernah PASCA, bukan belum_aktif)', klK2.ok && klK2.body.keaktifan === 'berakhir', klK2.body.keaktifan);
  const kfQ7a = await admin.get('/api/klien?keaktifan=berakhir');
  cek('filter berakhir memuat K2 setelah Q7', kfQ7a.ok && (kfQ7a.body.rows || kfQ7a.body).some(x => x.id === K2));
  const kfQ7b = await admin.get('/api/klien?keaktifan=belum_aktif');
  cek('filter belum_aktif TIDAK memuat K2 setelah Q7 (pernah dibimbing)', kfQ7b.ok && !(kfQ7b.body.rows || kfQ7b.body).some(x => x.id === K2));
  const d3 = await admin.get('/api/dashboard');
  // berakhir = baseB: K keluar dari berakhir saat jadi aktif (-1), K2 masuk (+1).
  cek('dashboard setelah Q7: klienAktif baseline+1, berakhir baseline (netto)', d3.ok && d3.body.klienAktif === baseA + 1 && d3.body.klienBerakhir === baseB, JSON.stringify({ a: d3.body.klienAktif, b: d3.body.klienBerakhir }));
  const akh = await admin.post(`/api/klien/${K}/pengakhiran`, { alasan: 'Selesai', tgl_pengakhiran: '2026-12-11' });
  cek('POST pengakhiran K 200', akh.ok, JSON.stringify(akh.body));
  const kl3 = await admin.get('/api/klien/' + K);
  const kedPBAkhir = (kl3.body.kedudukan || []).find(x => x.program === 'PB');
  cek('pengakhiran: klien Berakhir + kedudukan PB ikut Selesai', kl3.ok && kl3.body.keaktifan === 'berakhir' && kl3.body.status === 'Selesai' && kedPBAkhir && kedPBAkhir.status === 'Selesai', JSON.stringify({ k: kl3.body.keaktifan, s: kedPBAkhir && kedPBAkhir.status }));
  const kfAkh = await admin.get('/api/klien?keaktifan=berakhir');
  cek('filter berakhir memuat K setelah pengakhiran (pernah PASCA)', kfAkh.ok && (kfAkh.body.rows || kfAkh.body).some(x => x.id === K));
  const d4 = await admin.get('/api/dashboard');
  // berakhir = baseB+1: K kembali berakhir (pengakhiran); K2 tetap berakhir via Q7.
  cek('dashboard akhir: klienAktif baseline, berakhir baseline+1', d4.ok && d4.body.klienAktif === baseA && d4.body.klienBerakhir === baseB + 1, JSON.stringify({ a: d4.body.klienAktif, b: d4.body.klienBerakhir }));

  console.log('== 10. Peran: PK hanya caseload + Kasi seksi ==');
  const dpk = await fayhsa.get('/api/dashboard');
  cek('PK fayhsa (BKD): hanya caseload seed-nya (2), bukan klien uji', dpk.ok && dpk.body.totalKlien === 2, JSON.stringify({ t: dpk.body.totalKlien }));
  const kpk = await fayhsa.get('/api/klien/' + K);
  cek('PK bukan caseload -> 403 Profil 360', kpk.status === 403, JSON.stringify(kpk.body));
  const dkasi = await kasi.get('/api/dashboard');
  // Rina (contoh seed) kategori Anak — Kasi BKD hanya melihat 4 Dewasa.
  cek('Kasi BKD: totalKlien 4 (Dewasa saja: Budi, Andi, K, K2)', dkasi.ok && dkasi.body.totalKlien === 4, JSON.stringify({ t: dkasi.body.totalKlien }));

  console.log('== 11. Label tampilan (klarifikasi 08:29 WIB) di app.js yang disajikan ==');
  const appJs = await fetch(BASE + '/app.js').then(r => r.text());
  cek('app.js tersaji + memuat label Sedang dalam Pembimbingan', appJs.includes('Sedang dalam Pembimbingan'));
  cek('app.js: lencana per-klien lama Aktif sudah diganti (tidak ada badge Aktif polos)', !appJs.includes('<span class="badge">Aktif</span>'));
  cek('app.js: memuat label Belum aktif (tiga keadaan) + opsi filter belum_aktif', appJs.includes('Belum aktif') && appJs.includes('belum_aktif'));
  cek('app.js: memuat penanda Litmas lalu + penjelasan kartu Litmas berjalan', appJs.includes('Litmas lalu') && appJs.includes('Litmas 2026 ke bawah dianggap sudah selesai'));

  console.log('== 12. Akses pembuatan Litmas (klarifikasi 08:41 WIB) ==');
  // Matriks 'litmas/buat' bawaan masih memberi PK/Kasubsi Bimkemas/Bimker
  // buat=1 — penolakan 403 baru berlaku setelah ADMIN_TU mengubah matriks
  // (bukan lewat kode). Simulasi tindakan ADMIN_TU itu di DB uji ini,
  // lewat PUT /api/hak-akses (endpoint resmi menu Hak Akses).
  const hak = await admin.put('/api/hak-akses', { perubahan: [
    { modul: 'litmas', peran: 'PK', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 1, boleh_hapus: 0 },
    { modul: 'litmas', peran: 'KASUBSI_BIMKEMAS', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 1, boleh_hapus: 0 },
    { modul: 'litmas', peran: 'KASUBSI_BIMKER', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 1, boleh_hapus: 0 },
  ] });
  cek('ADMIN_TU mengubah matriks litmas/buat PK+Bimkemas+Bimker -> 0', hak.ok, JSON.stringify(hak.body));
  const ck3 = await admin.post('/api/klien', { nama: 'UJI V122 AKSES', kategori: 'Dewasa', jenis_program: 'SIDANG', tgl_lahir: '1992-02-02' });
  cek('POST /api/klien uji akses 200', ck3.ok, JSON.stringify(ck3.body));
  const K3 = ck3.body.id;
  const litBody = (no, pkId) => ({ klien_id: K3, jenis_litmas: 'SIDANG', no_permintaan: no, pemohon: 'PN Jakarta Barat', tgl_permintaan: '2027-01-05', ...(pkId ? { pk_id: pkId } : {}) });
  const pk403 = await fayhsa.post('/api/litmas', litBody('LIT-AKS-001', fayhsa.user.id));
  cek('PK tanpa fungsi OPERATOR_REGISTRASI -> POST /api/litmas 403 (walau pk_id dirinya sendiri)', pk403.status === 403, JSON.stringify(pk403.body));
  const pkA403 = await pkAnak.post('/api/litmas', litBody('LIT-AKS-002'));
  cek('PK lain (BKA) -> POST /api/litmas 403', pkA403.status === 403, JSON.stringify(pkA403.body));
  const reg201 = await reg.post('/api/litmas', litBody('LIT-AKS-003', fayhsa.user.id));
  cek('Registrasi (Kasubsi Registrasi) -> POST /api/litmas 201', reg201.ok, JSON.stringify(reg201.body));
  const L3 = reg201.body.id;
  const dl3 = await reg.get('/api/litmas/' + L3);
  cek('Litmas baru menyimpan pk_id PK yang ditunjuk', dl3.ok && String(dl3.body.pk_id) === String(fayhsa.user.id), JSON.stringify({ pk: dl3.body.pk_id }));
  const adm201 = await admin.post('/api/litmas', litBody('LIT-AKS-004'));
  cek('ADMIN_TU -> POST /api/litmas 201', adm201.ok, JSON.stringify(adm201.body));
  // Alur penunjukan — mekanisme yang disebut rancangan §4.1:
  // daftar Litmas lewat litmas.pk_id + Monitoring/alur lewat
  // alurScopeWhere. Keduanya terverifikasi; PK lain tidak melihatnya.
  const lf = await fayhsa.get('/api/litmas');
  const rowsF = lf.body.rows || lf.body;
  cek('Penunjukan: Litmas muncul di daftar Litmas PK yang ditunjuk', lf.ok && rowsF.some(x => x.id === L3), JSON.stringify({ n: rowsF.length }));
  const la = await pkAnak.get('/api/litmas');
  const rowsA = la.body.rows || la.body;
  cek('Penunjukan: PK lain TIDAK melihat Litmas itu', la.ok && !rowsA.some(x => x.id === L3));
  const alF = await fayhsa.get('/api/alur?limit=100');
  const alurF = (alF.body.rows || alF.body).find(a => a.litmas_id === L3);
  cek('Penunjukan: alur Litmas muncul di Monitoring PK yang ditunjuk (alurScopeWhere)', !!alurF && String(alurF.pk_id) === String(fayhsa.user.id), JSON.stringify(alurF));
  const alA = await pkAnak.get('/api/alur?limit=100');
  cek('Penunjukan: alur Litmas TIDAK muncul di Monitoring PK lain', alA.ok && !(alA.body.rows || alA.body).some(a => a.litmas_id === L3));
  // TEMUAN (bukan ekspektasi rancangan — dilaporkan ke parent):
  // getKlienFor/klienScope memakai klien.pk_id, BUKAN litmas.pk_id.
  // Selama klien belum ditunjuk ke PK itu (PUT /api/klien/:id/pk),
  // PK yang ditunjuk lewat Litmas melihat barisnya di daftar + alur,
  // tetapi belum bisa membuka detail Litmas/Profil 360, belum masuk
  // caseload/agenda, dan PUT Litmas 403. Penunjukan klien adalah
  // langkah Registrasi (bukan PK) — alur kerja lengkapnya diuji di bawah.
  const kfPre = await fayhsa.get('/api/klien/' + K3);
  cek('TEMUAN: sebelum penunjukan klien, Profil 360 masih 403 untuk PK yang ditunjuk (klien.pk_id belum diisi)', kfPre.status === 403, JSON.stringify(kfPre.body));
  const putPre = await fayhsa.put('/api/litmas/' + L3, { status: 'Diproses' });
  cek('TEMUAN: sebelum penunjukan klien, PUT Litmas oleh PK yang ditunjuk masih 403', putPre.status === 403, JSON.stringify(putPre.body));
  const agPre = await fayhsa.get('/api/agenda?dari=2027-01-01&sampai=2027-01-31');
  cek('TEMUAN: sebelum penunjukan klien, deadline Litmas belum masuk agenda PK yang ditunjuk', agPre.ok && !(agPre.body.items || agPre.body).some(x => x.ref_type === 'litmas' && x.ref_id === L3));
  const kaAkses = await pkAnak.get('/api/klien/' + K3);
  cek('Penunjukan: Profil 360 K3 tertutup untuk PK lain (403)', kaAkses.status === 403, JSON.stringify(kaAkses.body));
  // Penunjukan klien (langkah Registrasi yang sudah ada — bukan PK):
  // PUT /api/klien/:id/pk mengisi klien.pk_id; sesudah itu PK yang
  // ditunjuk bisa membuka + mengerjakan Litmas-nya.
  const tunjuk = await reg.put('/api/klien/' + K3 + '/pk', { pk_id: fayhsa.user.id });
  cek('Registrasi menunjuk PK ke klien (PUT /api/klien/:id/pk 200)', tunjuk.ok, JSON.stringify(tunjuk.body));
  const kfAkses = await fayhsa.get('/api/klien/' + K3);
  cek('Penunjukan: Profil 360 K3 bisa dibuka PK yang ditunjuk (caseload)', kfAkses.ok && kfAkses.body.id === K3, JSON.stringify(kfAkses.body).slice(0, 120));
  const putPk = await fayhsa.put('/api/litmas/' + L3, { status: 'Diproses' });
  cek('PK pemilik tetap bisa PUT /api/litmas/:id (pengerjaan, bukan pembuatan)', putPk.ok, JSON.stringify(putPk.body));
  const agPost = await fayhsa.get('/api/agenda?dari=2027-01-01&sampai=2027-01-31');
  cek('Penunjukan: deadline Litmas masuk agenda PK yang ditunjuk', agPost.ok && (agPost.body.items || agPost.body).some(x => x.ref_type === 'litmas' && x.ref_id === L3), JSON.stringify(agPost.body).slice(0, 200));
  // PK pemegang fungsi OPERATOR_REGISTRASI tetap bisa membuat.
  // (K3 kini sudah caseload fayhsa, jadi 403/201 di sini murni gerbang.)
  const fns = await admin.get('/api/fungsi');
  const fReg = (fns.body.fungsi || []).find(f => f.kode === 'OPERATOR_REGISTRASI');
  cek('GET /api/fungsi memuat OPERATOR_REGISTRASI', !!fReg, JSON.stringify(fns.body).slice(0, 150));
  const beri = await admin.post('/api/users/' + fayhsa.user.id + '/fungsi', { fungsi_id: fReg.id });
  cek('ADMIN_TU memberi fungsi OPERATOR_REGISTRASI ke fayhsa', beri.ok, JSON.stringify(beri.body));
  const pkF201 = await fayhsa.post('/api/litmas', litBody('LIT-AKS-005'));
  cek('PK pemegang fungsi OPERATOR_REGISTRASI -> POST /api/litmas 201', pkF201.ok, JSON.stringify(pkF201.body));
  const cabut = await admin.req('DELETE', '/api/users/' + fayhsa.user.id + '/fungsi/' + fReg.id);
  cek('ADMIN_TU mencabut fungsi OPERATOR_REGISTRASI dari fayhsa', cabut.ok, JSON.stringify(cabut.body));
  const pk403b = await fayhsa.post('/api/litmas', litBody('LIT-AKS-006'));
  cek('Setelah fungsi dicabut, PK -> POST /api/litmas 403 lagi', pk403b.status === 403, JSON.stringify(pk403b.body));
  // UI: tombol tambah hanya untuk Registrasi + teks empty-state baru.
  cek('app.js: helper bisaBuatLitmas + pesan Hanya Registrasi', appJs.includes('bisaBuatLitmas') && appJs.includes('Hanya Registrasi yang bisa menambah Litmas'));
  cek('app.js: empty-state Profil 360 "Litmas dibuat Registrasi atas permintaan"', appJs.includes('Litmas dibuat Registrasi atas permintaan'));
  cek('app.js: teks lama "Litmas dibuat PK atas permintaan" sudah hilang', !appJs.includes('Litmas dibuat PK atas permintaan'));

  console.log(`\nHASIL: ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('ERROR SKRIP:', e); process.exit(1); });
