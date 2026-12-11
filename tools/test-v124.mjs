// Uji v1.24 — status klien HANYA turunan (keputusan Fayhsa 11 Des 2026 12:37 WIB).
// Jalankan: node tools/test-v124.mjs   (server harus sudah jalan di BASE)
// Env: BASE (default http://localhost:3121), DB (fresh|snapshot|terintegrasi),
//   UJI_PASS (password akun uji di DB terintegrasi; default 'uji12345'),
//   DB_PATH (path file DB salinan uji — dipakai cek SQL langsung: kasus
//   gerbang + guard perbaikan; bila kosong, cek SQL itu dilewati).
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: DB fresh/snapshot memakai akun seed (admin/admin123,
// kepala/kepala123, kasi_bkd/kasi123, kasubsi_reg/reg123,
// fayhsa/fayhsa123 = PK BKD, pk_anak/pk123 = PK BKA). DB terintegrasi
// memakai akun asli yang password-nya di-set di SALINAN uji saja.
import { DatabaseSync } from 'node:sqlite';
const BASE = process.env.BASE || 'http://localhost:3121';
const DB = process.env.DB || 'fresh';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
const DB_PATH = process.env.DB_PATH || '';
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
  async req(method, path, body, form) {
    const h = { Cookie: this.cookie };
    let b;
    if (form) { b = form; }
    else if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b); }
  put(p, b) { return this.req('PUT', p, b); }
  async postCSV(path, csvText, filename) {
    const fd = new FormData();
    fd.append('file', new Blob([csvText], { type: 'text/csv' }), filename);
    return this.req('POST', path, undefined, fd);
  }
}
const sql = DB_PATH ? new DatabaseSync(DB_PATH) : null;
const sql1 = (q, ...p) => sql.prepare(q).get(...p);
const admin = new Klien();
const kepala = new Klien();
const kasi = new Klien();
const kasubsi = new Klien();
const pkDewasa = new Klien();
const pkAnak = new Klien();

async function main() {
  console.log(`== v1.24 — DB=${DB} BASE=${BASE} ==`);
  if (DB === 'terintegrasi') {
    await admin.login('fayhsa', UJI_PASS); // ADMIN_TU
    await pkDewasa.login('tiurma.herliwaty', UJI_PASS); // PK id 71 (Litmas-saja -> Hendra 105577)
    await pkAnak.login('amalia.lathifah', UJI_PASS); // PK id 26 (kontrol)
    // Kepala/Kasi/Kasubsi terintegrasi tidak diuji di sini (kredensial akun
    // asli tidak dipakai untuk uji); peran itu diuji penuh di mode fresh.
  } else {
    await admin.login('admin', 'admin123');
    await kepala.login('kepala', 'kepala123');
    await kasi.login('kasi_bkd', 'kasi123');
    await kasubsi.login('kasubsi_reg', 'reg123');
    await pkDewasa.login('fayhsa', 'fayhsa123');
    await pkAnak.login('pk_anak', 'pk123');
  }

  const d0 = await admin.get('/api/dashboard');
  cek('dashboard 200', d0.ok, JSON.stringify(d0.body).slice(0, 120));
  const baseTotal = d0.ok ? d0.body.totalKlien : -1;
  const baseAktif = d0.ok ? d0.body.klienAktif : -1;
  const baseBerakhir = d0.ok ? d0.body.klienBerakhir : -1;
  console.log(`  (baseline total=${baseTotal} aktif=${baseAktif} berakhir=${baseBerakhir} litmasJalan=${d0.body.litmasJalan})`);
  cek('dashboard aktif + berakhir = total', baseAktif + baseBerakhir === baseTotal, `${baseAktif}+${baseBerakhir} vs ${baseTotal}`);
  if (DB === 'snapshot') cek('angka acuan snapshot+seed: total 9694 / aktif 2591 / berakhir 7103 / litmasJalan 9',
    baseTotal === 9694 && baseAktif === 2591 && baseBerakhir === 7103 && d0.body.litmasJalan === 9,
    `total=${baseTotal} aktif=${baseAktif} berakhir=${baseBerakhir} litmasJalan=${d0.body.litmasJalan}`);
  if (DB === 'terintegrasi') cek('angka acuan terintegrasi: total 9691 / aktif 2589 / berakhir 7102 / litmasJalan 9',
    baseTotal === 9691 && baseAktif === 2589 && baseBerakhir === 7102 && d0.body.litmasJalan === 9,
    `total=${baseTotal} aktif=${baseAktif} berakhir=${baseBerakhir} litmasJalan=${d0.body.litmasJalan}`);

  // ---------- §1. Kunci ubah status manual ----------
  console.log('== 1. PUT /api/klien/:id/status dikunci (410, semua peran) ==');
  // Target: klien pertama dari daftar admin (ada di semua DB).
  const daftar = await admin.get('/api/klien?limit=1');
  const target = daftar.body.rows ? daftar.body.rows[0] : daftar.body[0];
  const TID = target.id;
  const sblm = await admin.get('/api/klien/' + TID);
  const statusSblm = sblm.body.status;
  const aktor = [['ADMIN_TU', admin], ['PK-dewasa', pkDewasa], ['PK-anak', pkAnak]];
  if (DB !== 'terintegrasi') aktor.push(['KEPALA', kepala], ['KASI', kasi], ['KASUBSI_REG', kasubsi]);
  for (const [nama, ak] of aktor) {
    const r = await ak.put('/api/klien/' + TID + '/status', { status: 'Pembimbingan' });
    cek(`PUT status ${nama} -> 410`, r.status === 410, `status ${r.status} body=${JSON.stringify(r.body).slice(0, 100)}`);
  }
  const rSembarang = await admin.put('/api/klien/' + TID + '/status', { status: 'STATUS-SEMBA-RANG-XYZ' });
  cek('PUT status nilai sembarang -> 410 (tidak tersimpan)', rSembarang.status === 410, `status ${rSembarang.status}`);
  const rAnon = await fetch(BASE + '/api/klien/' + TID + '/status', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Selesai' }) });
  cek('PUT status tanpa login -> 401', rAnon.status === 401, `status ${rAnon.status}`);
  const ssdh = await admin.get('/api/klien/' + TID);
  cek('status tersimpan TIDAK berubah setelah semua PUT terkunci', ssdh.body.status === statusSblm, `sebelum=${statusSblm} sesudah=${ssdh.body.status}`);
  if (DB === 'terintegrasi') {
    // Hendra Afrianto 105577: PK Litmas-saja (Tiurma) dulu 200 di v1.23 — kini 410.
    const hendraSblm = await admin.get('/api/klien/105577');
    const rT = await pkDewasa.put('/api/klien/105577/status', { status: 'Selesai' });
    cek('PUT status PK Litmas-saja (Tiurma -> Hendra) -> 410', rT.status === 410, `status ${rT.status}`);
    const hendraSsdh = await admin.get('/api/klien/105577');
    cek('Hendra status tersimpan tidak berubah', hendraSsdh.body.status === hendraSblm.body.status, `${hendraSblm.body.status} -> ${hendraSsdh.body.status}`);
    const rA = await pkAnak.put('/api/klien/105577/status', { status: 'Selesai' });
    cek('PUT status PK lain (Amalia -> Hendra) -> 410', rA.status === 410, `status ${rA.status}`);
  }
  // PUT tahapan tidak bisa menyelundupkan status (whitelist field).
  const rTahap = await admin.put('/api/klien/' + TID + '/tahapan', { status: 'Selesai', tgl_terima: sblm.body.tgl_terima || '2026-01-05' });
  const sTahap = await admin.get('/api/klien/' + TID);
  cek('PUT tahapan + status -> status tersimpan tetap', sTahap.body.status === statusSblm, `status=${sTahap.body.status} (resp ${rTahap.status})`);

  // ---------- §2. Status murni turunan ----------
  console.log('== 2. Tampilan/hitungan dari derivasi ==');
  const tanpaFilter = await admin.get('/api/klien?limit=1');
  const totalTanpa = tanpaFilter.body.total;
  const dgnStatus = await admin.get('/api/klien?limit=1&status=Pembimbingan');
  cek('?status= diabaikan (total sama seperti tanpa filter)', dgnStatus.body.total === totalTanpa, `dengan=${dgnStatus.body.total} tanpa=${totalTanpa}`);
  let jmlKeaktifan = 0;
  for (const k of ['aktif', 'berakhir', 'belum_aktif']) {
    const r = await admin.get(`/api/klien?limit=1&keaktifan=${k}`);
    cek(`?keaktifan=${k} 200`, r.ok, `status ${r.status}`);
    jmlKeaktifan += r.body.total || 0;
    if (k === 'aktif') cek('?keaktifan=aktif total = dashboard klienAktif', r.body.total === baseAktif, `${r.body.total} vs ${baseAktif}`);
  }
  cek('?keaktifan= aktif+berakhir+belum_aktif = total', jmlKeaktifan === baseTotal, `${jmlKeaktifan} vs ${baseTotal}`);
  // Profil 360: keaktifan hadir; kasus nyata Habaib (19 kasus Pembimbingan tanpa PASCA).
  const habaib = await admin.get('/api/klien/100324');
  if (habaib.ok) {
    cek('Habaib 100324: keaktifan belum_aktif walau tersimpan Pembimbingan',
      habaib.body.keaktifan === 'belum_aktif' && habaib.body.status === 'Pembimbingan',
      `keaktifan=${habaib.body.keaktifan} status=${habaib.body.status}`);
    const ked = (habaib.body.kedudukan || []).map(x => `${x.program}/${x.tahap}/${x.status}`).join(',');
    cek('Habaib: satu-satunya kedudukan DIVERSI PRA Aktif (tanpa PASCA)',
      (habaib.body.kedudukan || []).length === 1 && ked.includes('DIVERSI/PRA_AJUDIKASI/Aktif'), ked);
  } else console.log('  (skip Habaib: bukan DB data — hanya snapshot/terintegrasi)');
  const lap = await admin.get('/api/laporan');
  cek('laporan klienAktif = dashboard klienAktif', lap.ok && lap.body.klienAktif === baseAktif, `lap=${lap.body.klienAktif} dash=${baseAktif}`);
  const peta = await admin.get('/api/peta-sebaran');
  cek('peta aktif = dashboard klienAktif', peta.ok && peta.body.aktif === baseAktif, `peta=${peta.body.aktif} dash=${baseAktif}`);
  const buku = await admin.get('/api/buku-register?limit=5');
  const barisBuku = buku.body.rows || buku.body;
  cek('buku-register baris membawa keaktifan turunan', Array.isArray(barisBuku) && barisBuku.length > 0 && barisBuku.every(r => ['aktif', 'berakhir', 'belum_aktif'].includes(r.keaktifan)),
    JSON.stringify(barisBuku.slice(0, 1)));
  const bukuLitmas = await admin.get('/api/buku-register?limit=5&jenis_layanan=Litmas');
  cek('buku-register jenis_layanan=Litmas 200 + bawa keaktifan', bukuLitmas.ok && (bukuLitmas.body.rows || []).every(r => ['aktif', 'berakhir', 'belum_aktif'].includes(r.keaktifan)),
    `total=${bukuLitmas.body.total}`);
  // Daftar Klien per baris membawa keaktifan (dipakai UI, bukan status tersimpan).
  const list5 = await admin.get('/api/klien?limit=5');
  cek('daftar klien per baris membawa keaktifan', (list5.body.rows || []).every(r => ['aktif', 'berakhir', 'belum_aktif'].includes(r.keaktifan)),
    JSON.stringify((list5.body.rows || []).slice(0, 1).map(r => r.keaktifan)));

  // ---------- §3-4. Fresh: cermin saat pembuatan + pengakhiran E2E ----------
  if (DB === 'fresh') {
    console.log('== 3. Cermin status saat pembuatan (fresh) ==');
    const cb = await admin.post('/api/klien', { nama: 'UJI V124 PB', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-01-01' });
    cek('POST /api/klien PB 200', cb.ok, JSON.stringify(cb.body));
    const KPB = cb.body.id;
    const dPB = await admin.get('/api/klien/' + KPB);
    cek('klien PB baru: tersimpan Pembimbingan + turunan aktif', dPB.body.status === 'Pembimbingan' && dPB.body.keaktifan === 'aktif', `status=${dPB.body.status} keaktifan=${dPB.body.keaktifan}`);
    const cd = await admin.post('/api/klien', { nama: 'UJI V124 DIVERSI', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-05-05' });
    const KD = cd.body.id;
    const dD = await admin.get('/api/klien/' + KD);
    cek('klien DIVERSI baru: tersimpan Litmas + turunan belum_aktif', dD.body.status === 'Litmas' && dD.body.keaktifan === 'belum_aktif', `status=${dD.body.status} keaktifan=${dD.body.keaktifan}`);
    const cs = await admin.post('/api/klien', { nama: 'UJI V124 ABAIKAN', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1988-03-03', status: 'Selesai' });
    const KS = cs.body.id;
    const dS = await admin.get('/api/klien/' + KS);
    cek('POST /api/klien dengan status=Selesai di body -> diabaikan (cermin Pembimbingan, aktif)', dS.body.status === 'Pembimbingan' && dS.body.keaktifan === 'aktif', `status=${dS.body.status} keaktifan=${dS.body.keaktifan}`);

    console.log('== 4. Pengakhiran ujung-ke-ujung (fresh) ==');
    const d0b = await admin.get('/api/dashboard');
    const aktifSblm = d0b.body.klienAktif;
    const ak = await admin.post(`/api/klien/${KPB}/pengakhiran`, { alasan: 'Selesai' });
    cek('POST pengakhiran 200', ak.ok, JSON.stringify(ak.body));
    const dAkhir = await admin.get('/api/klien/' + KPB);
    const kedPB = (dAkhir.body.kedudukan || []).find(x => x.program === 'PB');
    cek('pengakhiran: keaktifan berakhir + tersimpan Selesai + kedudukan PB Selesai',
      dAkhir.body.keaktifan === 'berakhir' && dAkhir.body.status === 'Selesai' && kedPB && kedPB.status === 'Selesai',
      `keaktifan=${dAkhir.body.keaktifan} status=${dAkhir.body.status} ked=${kedPB && kedPB.status}`);
    const d1 = await admin.get('/api/dashboard');
    cek('pengakhiran: dashboard aktif berkurang 1', d1.body.klienAktif === aktifSblm - 1, `${aktifSblm} -> ${d1.body.klienAktif}`);
    cek('pengakhiran: total tidak berubah', d1.body.totalKlien === d0b.body.totalKlien, `${d0b.body.totalKlien} -> ${d1.body.totalKlien}`);
    // PUT status setelah pengakhiran tetap 410 (tidak bisa "menghidupkan" lagi).
    const rHidup = await admin.put('/api/klien/' + KPB + '/status', { status: 'Pembimbingan' });
    const dHidup = await admin.get('/api/klien/' + KPB);
    cek('PUT status pasca-pengakhiran -> 410 + tetap berakhir', rHidup.status === 410 && dHidup.body.keaktifan === 'berakhir', `put=${rHidup.status} keaktifan=${dHidup.body.keaktifan}`);

    console.log('== 5. Impor CSV menulis cermin (fresh) ==');
    const csv = 'nama,kategori,jenis_program,tgl_lahir,tgl_mulai,status\nUJI V124 IMPOR PB,Dewasa,PB,1991-02-02,2026-01-05,Registrasi\nUJI V124 IMPOR DIV,Anak,DIVERSI,2013-04-04,2026-01-05,Pembimbingan\n';
    const imp = await admin.postCSV('/api/import/klien', csv, 'uji-v124.csv');
    cek('impor CSV 2 baris masuk', imp.ok && imp.body.imported === 2, JSON.stringify(imp.body).slice(0, 200));
    const cariPB = await admin.get('/api/klien?q=' + encodeURIComponent('UJI V124 IMPOR PB') + '&limit=5');
    const rPB = (cariPB.body.rows || [])[0];
    cek('impor PB: tersimpan Pembimbingan (bukan salinan Registrasi) + aktif', rPB && rPB.status === 'Pembimbingan' && rPB.keaktifan === 'aktif', JSON.stringify(rPB && { s: rPB.status, k: rPB.keaktifan }));
    const cariDV = await admin.get('/api/klien?q=' + encodeURIComponent('UJI V124 IMPOR DIV') + '&limit=5');
    const rDV = (cariDV.body.rows || [])[0];
    cek('impor DIVERSI: tersimpan Litmas (bukan salinan Pembimbingan) + belum_aktif', rDV && rDV.status === 'Litmas' && rDV.keaktifan === 'belum_aktif', JSON.stringify(rDV && { s: rDV.status, k: rDV.keaktifan }));
  }

  // ---------- §6. Kasus gerbang via SQL langsung (butuh DB_PATH) ----------
  if (sql && DB === 'fresh') {
    console.log('== 6. Gerbang k.status<>\'Selesai\' (SQL langsung, fresh) ==');
    // Ambil klien DIVERSI uji (KD): aktifkan kedudukan PASCA-nya lewat SQL
    // tidak mungkin tanpa mengubah makna — jadi buat kasus gerbang dari
    // klien PB uji kedua (KS, masih aktif): set tersimpan Selesai via SQL
    // sementara kedudukan PB-nya masih Aktif.
    const ksRow = sql1(`SELECT id FROM klien WHERE nama='UJI V124 ABAIKAN'`);
    if (ksRow) {
      const dashSblm = await admin.get('/api/dashboard');
      sql.prepare(`UPDATE klien SET status='Selesai' WHERE id=?`).run(ksRow.id);
      const dG = await admin.get('/api/klien/' + ksRow.id);
      cek('gerbang: tersimpan Selesai + kedudukan PB Aktif terbuka -> tetap berakhir', dG.body.keaktifan === 'berakhir', `keaktifan=${dG.body.keaktifan} status=${dG.body.status}`);
      const dashSsdh = await admin.get('/api/dashboard');
      cek('gerbang: dashboard aktif berkurang tepat 1 (veto gerbang bekerja)', dashSsdh.body.klienAktif === dashSblm.body.klienAktif - 1, `${dashSblm.body.klienAktif} -> ${dashSsdh.body.klienAktif}`);
      // Tutup kedudukan via SQL (simulasi tutupKedudukanAktif) -> tetap berakhir.
      sql.prepare(`UPDATE kedudukan_hukum SET status='Selesai' WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND status='Aktif'`).run(String(ksRow.id), String(ksRow.id));
      const dG2 = await admin.get('/api/klien/' + ksRow.id);
      cek('gerbang: setelah kedudukan ditutup -> tetap berakhir', dG2.body.keaktifan === 'berakhir', `keaktifan=${dG2.body.keaktifan}`);
      // Kembalikan ke keadaan uji normal: hapus klien uji gerbang ini dari
      // hitungan dengan pengakhiran resmi sudah tercapai (tersimpan Selesai
      // + kedudukan Selesai = berakhir yang sah).
    } else console.log('  (skip gerbang: klien uji tidak ditemukan)');
    console.log('== 7. Guard perbaikan: status tidak bisa diedit (SQL langsung, fresh) ==');
    const perb = sql1(`SELECT id FROM perbaikan_data WHERE jenis='KLIEN' AND status='MENUNGGU' ORDER BY id LIMIT 1`);
    if (!perb) {
      sql.prepare(`INSERT INTO perbaikan_data (jenis,status,alasan,sumber,nama,no_register,data_json) VALUES ('KLIEN','MENUNGGU','uji v1.24','uji','UJI V124 PERB','',?)`)
        .run(JSON.stringify({ nama: 'UJI V124 PERB', kategori: 'Dewasa', jenis_program: 'PB', status: 'Pembimbingan' }));
    }
    const perb2 = sql1(`SELECT id FROM perbaikan_data WHERE jenis='KLIEN' AND status='MENUNGGU' ORDER BY id DESC LIMIT 1`);
    const rPerb = await admin.put('/api/perbaikan/' + perb2.id, { data: { status: 'Selesai' } });
    cek('PUT perbaikan KLIEN dengan status -> 400 ditolak', rPerb.status === 400, `status ${rPerb.status} body=${JSON.stringify(rPerb.body).slice(0, 120)}`);
    const rPerbOk = await admin.put('/api/perbaikan/' + perb2.id, { data: { nama: 'UJI V124 PERB OK' } });
    cek('PUT perbaikan KLIEN field lain tetap 200', rPerbOk.ok, `status ${rPerbOk.status}`);
  } else if (!sql) {
    console.log('== 6-7. (dilewati: DB_PATH tidak di-set — kasus gerbang + guard perbaikan butuh SQL langsung) ==');
  }

  // ---------- §8. Regresi: 0 baris hilang ----------
  const dAkhir = await admin.get('/api/dashboard');
  if (DB === 'fresh') {
    cek('fresh: total hanya naik oleh baris uji (3 klien + 2 impor + seed)', dAkhir.body.totalKlien === baseTotal + 5, `${baseTotal} -> ${dAkhir.body.totalKlien}`);
  } else {
    cek('snapshot/terintegrasi: total TIDAK berubah (hanya uji baca + PUT 410)', dAkhir.body.totalKlien === baseTotal, `${baseTotal} -> ${dAkhir.body.totalKlien}`);
    cek('snapshot/terintegrasi: aktif TIDAK berubah', dAkhir.body.klienAktif === baseAktif, `${baseAktif} -> ${dAkhir.body.klienAktif}`);
  }
  // Vendor + halaman utama tetap termuat (regresi v1.23).
  for (const f of ['vendor/dayjs.min.js', 'vendor/fuse.min.mjs', 'vendor/papaparse.min.js']) {
    const r = await fetch(BASE + '/' + f);
    cek(`GET /${f} 200`, r.status === 200, 'status ' + r.status);
  }

  console.log(`\n== HASIL v1.24 (${DB}): ${lulus} lulus, ${gagal} gagal ==`);
  if (sql) sql.close();
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('UJI CRASH:', e); process.exit(1); });
