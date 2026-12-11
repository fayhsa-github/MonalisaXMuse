// Uji v1.25 — aturan noreg sebagai batas keaktifan + Bebas Murni DILIPAT ke
// Berakhir (keputusan Fayhsa 11 Des 2026 21:25 WIB 'Berakhir aja'), drill-down
// kartu Beranda, jadwal Wajib Lapor turunan.
// Jalankan: node tools/test-v125.mjs   (server harus sudah jalan di BASE)
// Env: BASE (default http://localhost:3121), DB (fresh|snapshot|terintegrasi),
//   UJI_PASS (password akun PK uji di DB terintegrasi; default 'uji12345'),
//   ADMIN_PASS (password fayhsa di DB terintegrasi; default 'fayhsa123'
//     — akun seed; 'uji12345' TIDAK berlaku untuk fayhsa di salinan ini),
//   DB_PATH (path file DB salinan uji — dipakai cek SQL langsung: ekuivalensi
//     definisi Fayhsa, gate V9, md5 id klien, 0 baris hilang; bila kosong,
//     cek SQL itu dilewati),
//   RECON_DB (path salinan DB untuk uji rekonsiliasi --apply; bila kosong,
//     dibuat dari DB_PATH di /tmp).
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: DB fresh/snapshot memakai akun seed (admin/admin123,
// kepala/kepala123, kasi_bkd/kasi123, kasubsi_reg/reg123,
// fayhsa/fayhsa123 = PK BKD, pk_anak/pk123 = PK BKA). DB terintegrasi
// memakai akun asli yang password-nya di-set di SALINAN uji saja
// (fayhsa/fayhsa123 seed; tiurma/amalia/ahmad = uji12345 di salinan uji).
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE || 'http://localhost:3121';
const DB = process.env.DB || 'terintegrasi';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
const ADMIN_PASS = process.env.ADMIN_PASS || 'fayhsa123';
const DB_PATH = process.env.DB_PATH || '';
const HARI_INI = new Date().toISOString().slice(0, 10); // zona server = UTC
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
}
const sql = DB_PATH ? new DatabaseSync(DB_PATH) : null;
const sql1 = (q, ...p) => sql.prepare(q).get(...p);
const sqlAll = (q, ...p) => sql.prepare(q).all(...p);
// Fragmen SQL INDEPENDEN (ditulis dari rancangan, bukan salinan server.js)
// untuk cek ekuivalensi definisi Fayhsa + gate V9. Cabang B1 diabaikan di
// sini karena di DB uji registrasi B1 SELESAI berdasar hukum = 0 baris
// (dicek eksplisit di §2) — jadi noreg-saja setara dengan definisi penuh.
const KODE_PEMB = ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH'];
const kodeSQL = (k) => `(CASE WHEN INSTR(TRIM(${k}.no_register_lama),'.')>0 THEN UPPER(TRIM(SUBSTR(TRIM(${k}.no_register_lama),1,INSTR(TRIM(${k}.no_register_lama),'.')-1))) ELSE UPPER(TRIM(COALESCE(${k}.no_register_lama,''))) END)`;
const terdaftarNoregSQL = (k) => `((${k}.no_register_lama IS NOT NULL AND TRIM(${k}.no_register_lama)<>'') AND ${kodeSQL(k)} IN (${KODE_PEMB.map(v => `'${v}'`).join(',')}))`;
const litMatch = (k) => `l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')`;

const admin = new Klien();
const kepala = new Klien();
const kasi = new Klien();
const kasubsi = new Klien();
const pkDewasa = new Klien(); // tiurma (terintegrasi) / fayhsa (fresh)
const pkAnak = new Klien();   // amalia (terintegrasi) / pk_anak (fresh)
const ahmad = new Klien();    // PK id 25 (terintegrasi saja)

async function main() {
  console.log(`== v1.25 — DB=${DB} BASE=${BASE} hari_ini(server)=${HARI_INI} ==`);
  if (DB === 'terintegrasi') {
    await admin.login('fayhsa', ADMIN_PASS); // ADMIN_TU id 5
    await pkDewasa.login('tiurma.herliwaty', UJI_PASS); // PK id 71 (F4: Litmas-saja -> Hendra)
    await pkAnak.login('amalia.lathifah', UJI_PASS); // PK id 26 (kontrol F4)
    await ahmad.login('ahmad.saipulloh', UJI_PASS); // PK id 25, caseload 229
  } else {
    await admin.login('admin', 'admin123');
    await kepala.login('kepala', 'kepala123');
    await kasi.login('kasi_bkd', 'kasi123');
    await kasubsi.login('kasubsi_reg', 'reg123');
    await pkDewasa.login('fayhsa', 'fayhsa123');
    await pkAnak.login('pk_anak', 'pk123');
  }

  // Deteksi klien contoh seed (id 1-3, Budi/Andi/Rina): DB ekspor lama tanpa
  // users menjalankan seed; DB terintegrasi tidak. Ketiganya tanpa
  // no_register_lama -> belum_aktif (v1.25).
  const seedK = await admin.get('/api/klien/1');
  const SEED = (seedK.ok && seedK.body && seedK.body.is_contoh) ? 1 : 0;
  console.log(`  (klien contoh seed: ${SEED ? 'ada (+3 belum_aktif)' : 'tidak ada'})`);

  const d0 = await admin.get('/api/dashboard');
  cek('dashboard 200', d0.ok, JSON.stringify(d0.body).slice(0, 120));
  const T = d0.ok ? d0.body.totalKlien : -1;
  const A = d0.ok ? d0.body.klienAktif : -1;
  const B = d0.ok ? d0.body.klienBerakhir : -1;
  const PB = d0.ok ? d0.body.klienPembimbinganBerakhir : -1;
  const BM = d0.ok ? d0.body.klienBebasMurni : -1;
  const BA = d0.ok ? d0.body.klienBelumAktif : -1;
  console.log(`  (dashboard total=${T} aktif=${A} berakhir=${B} pemb-berakhir=${PB} bebas=${BM} belum=${BA} litmasJalan=${d0.body.litmasJalan} akhir30=${d0.body.akhirBimbinganJumlah} tanpaTglMulai=${d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah})`);

  // ---------- §1. Angka keaktifan 3-arah + sub-hitungan (lipatan) ----------
  console.log('== 1. Angka keaktifan 3-arah + Bebas Murni dilipat ==');
  cek('aktif + berakhir + belum_aktif = total', A + B + BA === T, `${A}+${B}+${BA} vs ${T}`);
  cek('berakhir = pembimbingan-berakhir + bebas murni', B === PB + BM, `${B} vs ${PB}+${BM}`);
  cek('Bebas Murni hadir sebagai SUB-hitungan (bukan keadaan keempat)', d0.body.klienBebasMurni != null && d0.body.klienPembimbinganBerakhir != null, 'klienBebasMurni/klienPembimbinganBerakhir harus ada di /api/dashboard');
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    const EXP = { total: 9691 + 3 * SEED, aktif: 2121, berakhir: 4617, pemb: 3179, bebas: 1438, belum: 2953 + 3 * SEED };
    cek(`angka acuan ${DB}: total ${EXP.total} / aktif 2121 / berakhir 4617 / pemb 3179 / bebas 1438 / belum ${EXP.belum}`,
      T === EXP.total && A === EXP.aktif && B === EXP.berakhir && PB === EXP.pemb && BM === EXP.bebas && BA === EXP.belum,
      `total=${T} aktif=${A} berakhir=${B} pemb=${PB} bebas=${BM} belum=${BA}`);
    cek('litmasJalan 9', d0.body.litmasJalan === 9, `litmasJalan=${d0.body.litmasJalan}`);
    cek('akhirBimbinganJumlah 72', d0.body.akhirBimbinganJumlah === 72, `jumlah=${d0.body.akhirBimbinganJumlah}`);
    cek('wajlapTanpaTglMulai 422', d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah === 422, JSON.stringify(d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah));
  }
  if (DB === 'fresh') {
    cek('fresh: hanya 3 klien contoh seed -> total 3, ketiganya belum_aktif', T === 3 && BA === 3 && A === 0 && B === 0, `total=${T} aktif=${A} berakhir=${B} belum=${BA}`);
  }
  // Filter ?keaktifan= tetap tiga nilai; bebas via ?bebas_murni=1.
  let jmlK = 0;
  for (const k of ['aktif', 'berakhir', 'belum_aktif']) {
    const r = await admin.get(`/api/klien?limit=1&keaktifan=${k}`);
    cek(`?keaktifan=${k} 200`, r.ok, `status ${r.status}`);
    jmlK += r.body.total || 0;
  }
  cek('?keaktifan= aktif+berakhir+belum_aktif = total', jmlK === T, `${jmlK} vs ${T}`);
  const rb = await admin.get('/api/klien?limit=1&keaktifan=berakhir&bebas_murni=1');
  const rb0 = await admin.get('/api/klien?limit=5&keaktifan=berakhir&bebas_murni=1');
  const rbRows = rb0.body.rows || [];
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek('?keaktifan=berakhir&bebas_murni=1 = 1438 (sub-himpunan)', rb.ok && rb.body.total === 1438, `total=${rb.body.total}`);
    cek('baris bebas_murni membawa flag bebas_murni=1 + keaktifan berakhir',
      rbRows.length > 0 && rbRows.every(r => r.bebas_murni === 1 && r.keaktifan === 'berakhir'),
      JSON.stringify(rbRows.slice(0, 1).map(r => ({ bm: r.bebas_murni, k: r.keaktifan }))));
  } else {
    cek('fresh: ?keaktifan=berakhir&bebas_murni=1 = 0 (belum ada bebas murni)',
      rb.ok && rb.body.total === 0 && rbRows.length === 0, `total=${rb.body.total}`);
  }
  // Laporan + peta memakai angka yang sama.
  const lap = await admin.get('/api/laporan?bulan=2026-12');
  cek('laporan: aktif/berakhir/pemb/bebas/belum = dashboard',
    lap.ok && lap.body.klienAktif === A && lap.body.klienBerakhir === B && lap.body.klienPembimbinganBerakhir === PB && lap.body.klienBebasMurni === BM && lap.body.klienBelumAktif === BA,
    JSON.stringify({ a: lap.body.klienAktif, b: lap.body.klienBerakhir, pb: lap.body.klienPembimbinganBerakhir, bm: lap.body.klienBebasMurni, ba: lap.body.klienBelumAktif }));
  const peta = await admin.get('/api/peta-sebaran');
  cek('peta: berakhir/bebas/belum = dashboard (tanpa kolom Bebas Murni sendiri)',
    peta.ok && peta.body.berakhir === B && peta.body.bebas_murni === BM && peta.body.belum_aktif === BA,
    JSON.stringify({ b: peta.body.berakhir, bm: peta.body.bebas_murni, ba: peta.body.belum_aktif }));

  // ---------- §2. Ekuivalensi definisi Fayhsa + gate V9 (SQL langsung) ----------
  if (sql && (DB === 'terintegrasi' || DB === 'snapshot')) {
    console.log('== 2. Definisi Fayhsa Bebas Murni + gate V9 (SQL) ==');
    const b1 = sql1(`SELECT COUNT(*) c FROM registrasi WHERE tahap='SELESAI' AND dasar_hukum_nomor IS NOT NULL AND TRIM(dasar_hukum_nomor)<>''`);
    cek('prasyarat: registrasi B1 SELESAI berdasar hukum = 0 (cabang B1 tak berpengaruh di data ini)', b1.c === 0, `c=${b1.c}`);
    // Definisi FINAL Fayhsa, ditulis independen: Litmas-only + ada Litmas
    // Selesai + max tgl_ekspirasi < hari ini.
    const fayhsa = sql1(`SELECT COUNT(*) c FROM klien k WHERE NOT (${terdaftarNoregSQL('k')})
      AND EXISTS (SELECT 1 FROM litmas l WHERE ${litMatch('k')} AND l.status='Selesai')
      AND (SELECT MAX(json_extract(l2.legacy_json,'$.tgl_ekspirasi')) FROM litmas l2 WHERE ${litMatch('k').replaceAll('l.', 'l2.')}) < date('now','localtime')`);
    cek('definisi Fayhsa (Litmas-only + Selesai + max eksp < hari ini) = 1438', fayhsa.c === 1438, `c=${fayhsa.c}`);
    // Gate V9 (rancangan §8.2 — definisi ASLI, jangan diubah): klasifikasi
    // SEKALI per klien, berurutan: tanpa-Litmas; Masuk = ada Masuk/Diproses
    // DAN TIDAK ada Selesai; lalu menurut max ekspirasi (bebas bila < hari
    // ini dan ada datanya; pending-ekspirasi bila >= hari ini;
    // pending-tanpa-data bila tak ada ekspirasi). 40 klien Masuk+Selesai
    // sekaligus jatuh ke kelompok ekspirasi (26/2/12) — status Masuknya
    // basi, tapi status Litmas TIDAK diubah (§8.4).
    const v9 = sql1(`WITH pk AS (
        SELECT k.id,
          MAX(CASE WHEN l.status='Masuk' THEN 1 ELSE 0 END) AS ada_masuk,
          MAX(CASE WHEN l.status='Diproses' THEN 1 ELSE 0 END) AS ada_diproses,
          MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END) AS ada_selesai,
          MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) AS eksp_max,
          COUNT(l.id) AS n_litmas
        FROM klien k LEFT JOIN litmas l ON ${litMatch('k')}
        WHERE NOT (${terdaftarNoregSQL('k')}) GROUP BY k.id),
      klas AS (SELECT id, CASE
          WHEN n_litmas=0 THEN 'tanpa'
          WHEN (ada_masuk=1 OR ada_diproses=1) AND ada_selesai=0 THEN 'masuk'
          WHEN eksp_max < date('now','localtime') THEN 'bebas'
          WHEN eksp_max >= date('now','localtime') THEN 'pending_eksp'
          WHEN eksp_max IS NULL THEN 'pending_tanpa'
          ELSE 'lain' END AS gol FROM pk)
      SELECT
        SUM(CASE WHEN gol='tanpa' THEN 1 ELSE 0 END) AS tanpa_litmas,
        SUM(CASE WHEN gol='masuk' THEN 1 ELSE 0 END) AS masuk,
        SUM(CASE WHEN gol='bebas' THEN 1 ELSE 0 END) AS bebas,
        SUM(CASE WHEN gol='pending_eksp' THEN 1 ELSE 0 END) AS pending_eksp,
        SUM(CASE WHEN gol='pending_tanpa' THEN 1 ELSE 0 END) AS pending_tanpa,
        SUM(CASE WHEN gol='lain' THEN 1 ELSE 0 END) AS lain,
        COUNT(*) AS total FROM klas`);
    console.log(`  (V9: tanpa=${v9.tanpa_litmas} masuk=${v9.masuk} bebas=${v9.bebas} pending_eksp=${v9.pending_eksp} pending_tanpa=${v9.pending_tanpa} lain=${v9.lain} total=${v9.total})`);
    cek('V9 Masuk 563', v9.masuk === 563, `masuk=${v9.masuk}`);
    cek('V9 Bebas Murni 1438', v9.bebas === 1438, `bebas=${v9.bebas}`);
    cek('V9 pending-ekspirasi 574', v9.pending_eksp === 574, `pending_eksp=${v9.pending_eksp}`);
    cek('V9 pending-tanpa-data 1815', v9.pending_tanpa === 1815, `pending_tanpa=${v9.pending_tanpa}`);
    cek(`V9 tanpa-Litmas ${1 + 3 * SEED} (1 Aldo + 3 seed bila ada)`, v9.tanpa_litmas === 1 + 3 * SEED, `tanpa=${v9.tanpa_litmas}`);
    cek('V9 tanpa kelompok lain', v9.lain === 0, `lain=${v9.lain}`);
    cek(`V9 total rollup belum-terdaftar ${4391 + 3 * SEED}`, v9.total === 4391 + 3 * SEED, `total=${v9.total}`);
    cek('V9 bebas == definisi Fayhsa (kesetaraan eksplisit)', v9.bebas === fayhsa.c, `${v9.bebas} vs ${fayhsa.c}`);
    // 564 Fayhsa = 563 Masuk + 1 tanpa Litmas (seed di luar: 3 tanpa Litmas).
    cek('Belum aktif = 2389 pending + 564 masih Masuk (563 Masuk + 1 tanpa Litmas)',
      BA === 2389 + 563 + 1 + 3 * SEED, `belum=${BA} (pending ${v9.pending_eksp + v9.pending_tanpa} + masuk ${v9.masuk} + tanpa ${v9.tanpa_litmas})`);
  } else {
    console.log('== 2. (dilewati: butuh DB_PATH + DB terintegrasi/snapshot) ==');
  }

  // ---------- §3. Rincian Litmas (b)/(c) + filter ?terdaftar= ----------
  console.log('== 3. Rincian Litmas terdaftar vs Litmas-only ==');
  const lr = d0.body.litmasRincian;
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek('rincian (b) terdaftar: 5838 baris / 4615 klien (168 Masuk / 5670 Selesai)',
      lr && lr.terdaftar.baris === 5838 && lr.terdaftar.klien === 4615 && lr.terdaftar.masuk === 168 && lr.terdaftar.selesai === 5670,
      JSON.stringify(lr && lr.terdaftar));
    cek('rincian (c) litmas-only: 5027 baris / 4390 klien (658 Masuk / 4369 Selesai)',
      lr && lr.litmas_only.baris === 5027 && lr.litmas_only.klien === 4390 && lr.litmas_only.masuk === 658 && lr.litmas_only.selesai === 4369,
      JSON.stringify(lr && lr.litmas_only));
  } else {
    cek('fresh: rincian Litmas = seed 2 baris litmas-only (1 Selesai + 1 Diproses)',
      lr && lr.terdaftar.baris === 0 && lr.litmas_only.baris === 2 && lr.litmas_only.klien === 2
      && lr.litmas_only.masuk === 1 && lr.litmas_only.selesai === 1, JSON.stringify(lr));
  }
  const t1 = await admin.get('/api/litmas?limit=1&terdaftar=1&tahun=semua');
  const t0 = await admin.get('/api/litmas?limit=1&terdaftar=0&tahun=semua');
  cek('?terdaftar=1 total = rincian (b) baris', t1.ok && lr && t1.body.total === lr.terdaftar.baris, `total=${t1.body.total} vs ${lr && lr.terdaftar.baris}`);
  cek('?terdaftar=0 total = rincian (c) baris', t0.ok && lr && t0.body.total === lr.litmas_only.baris, `total=${t0.body.total} vs ${lr && lr.litmas_only.baris}`);
  const lapR = lap.ok ? lap.body.litmasRincian : null;
  cek('laporan litmasRincian = dashboard litmasRincian',
    lapR && lr && lapR.terdaftar.baris === lr.terdaftar.baris && lapR.litmas_only.baris === lr.litmas_only.baris,
    JSON.stringify(lapR));

  // ---------- §4. Ground truth Joko/Yasin + arah A/B ----------
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    console.log('== 4. Ground truth keaktifan ==');
    const joko = await admin.get('/api/klien/109166');
    cek('Joko Soro Mulyadi (109166, REG-2026-21804010051) -> belum_aktif',
      joko.ok && joko.body.keaktifan === 'belum_aktif', `keaktifan=${joko.body.keaktifan} noreg=${joko.body.no_registrasi}`);
    const yasin = await admin.get('/api/klien/105543');
    cek('Yasin Hambali (105543, PB.D/16/XI/2026-501) -> aktif',
      yasin.ok && yasin.body.keaktifan === 'aktif', `keaktifan=${yasin.body.keaktifan} noreg_lama=${yasin.body.no_register_lama}`);
    for (const id of [109165, 109167, 109168, 109169, 109170]) {
      const r = await admin.get('/api/klien/' + id);
      cek(`arah-A klien ${id} -> belum_aktif`, r.ok && r.body.keaktifan === 'belum_aktif', `keaktifan=${r.body.keaktifan}`);
    }
    const akbar = await admin.get('/api/klien/100004');
    cek('arah-B Akbar Ramadhan (100004, DIVERSI noreg) -> tetap belum_aktif',
      akbar.ok && akbar.body.keaktifan === 'belum_aktif', `keaktifan=${akbar.body.keaktifan} noreg_lama=${akbar.body.no_register_lama}`);
    const aldo = await admin.get('/api/klien/100175');
    cek('Aldo Pratama (100175, tanpa baris Litmas) -> belum_aktif',
      aldo.ok && aldo.body.keaktifan === 'belum_aktif', `keaktifan=${aldo.body.keaktifan}`);
  }

  // ---------- §5. Drill-down = angka kartu; wajlap turunan ----------
  console.log('== 5. Drill-down kartu = angka kartu; wajlap turunan ==');
  const bj = await admin.get('/api/litmas?limit=1&berjalan=1&tahun=semua');
  const bj2 = await admin.get('/api/litmas?limit=1&berjalan=1');
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek('?berjalan=1 (tahun=semua) -> 9 global', bj.ok && bj.body.total === 9, `total=${bj.body.total}`);
    cek('?berjalan=1 mengabaikan filter tahun default', bj2.ok && bj2.body.total === 9, `total=${bj2.body.total}`);
  } else {
    cek('fresh: ?berjalan=1 -> 0 (belum ada Litmas)', bj.ok && bj.body.total === 0 && bj2.body.total === 0, `total=${bj.body.total}/${bj2.body.total}`);
  }
  const a30 = await admin.get('/api/klien?limit=1&akhir_30=1');
  cek('?akhir_30=1 = akhirBimbinganJumlah (72)', a30.ok && a30.body.total === d0.body.akhirBimbinganJumlah, `total=${a30.body.total} vs ${d0.body.akhirBimbinganJumlah}`);
  const ttm = await admin.get('/api/klien?limit=1&tanpa_tgl_mulai=1');
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek('?tanpa_tgl_mulai=1 = 422', ttm.ok && ttm.body.total === 422, `total=${ttm.body.total}`);
  } else {
    cek('fresh: ?tanpa_tgl_mulai=1 -> 0 (belum ada klien aktif)', ttm.ok && ttm.body.total === 0, `total=${ttm.body.total}`);
  }
  // Agenda hari ini: manual + turunan; turunan global 47.
  const agHari = await admin.get(`/api/agenda?dari=${HARI_INI}&sampai=${HARI_INI}`);
  const turHari = (Array.isArray(agHari.body) ? agHari.body : []).filter(x => x.turunan === 1);
  const manualHari = (Array.isArray(agHari.body) ? agHari.body : []).filter(x => x.jenis === 'Jadwal' && x.tanggal === HARI_INI);
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek(`agenda ${HARI_INI}: turunan jatuh tempo = 47`, agHari.ok && turHari.length === 47, `turunan=${turHari.length} total_item=${(agHari.body || []).length}`);
  }
  cek('agenda hari ini: semua item turunan berjenis Wajib Lapor Bulanan',
    turHari.every(x => x.jenis === 'Wajib Lapor Bulanan'), JSON.stringify(turHari.slice(0, 1)));
  cek('agenda hari ini: item turunan ref_type klien + ref_id terisi',
    turHari.every(x => x.ref_type === 'klien' && x.ref_id), 'ada turunan tanpa ref klien');
  cek('dashboard jadwalHariIni = turunan agenda hari ini + jadwal manual hari ini',
    d0.ok && d0.body.jadwalHariIni.length === turHari.length + manualHari.length,
    `dash=${d0.body.jadwalHariIni.length} turunan=${turHari.length} manual=${manualHari.length}`);
  // Hari 28-31: API dulu (limit besar), fallback SQL bila terpangkas.
  let n2831 = null;
  const listAktif = await admin.get('/api/klien?keaktifan=aktif&limit=5000');
  if (listAktif.ok && (listAktif.body.rows || []).length === (listAktif.body.total || 0)) {
    n2831 = (listAktif.body.rows || []).filter(k => { const d = Number(String(k.tgl_mulai || '').slice(8, 10)); return d >= 28 && d <= 31; }).length;
    console.log(`  (aktif tgl_mulai hari 28-31 via API: ${n2831})`);
  }
  if (n2831 === null && sql) {
    const r2831 = sql1(`SELECT COUNT(*) c FROM klien k WHERE ${terdaftarNoregSQL('k')}
      AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0') AND kh.status='Aktif' AND k.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND kh.program IN ('PB','CB','CMB','ASIMILASI','ASIMILASI_PIHAK3','ASIMILASI_NON_PIHAK3','CUTI_KELUARGA','CMK','PEMBINAAN_LPKA','PEMBINAAN_AWAL','MUTASI','PELAYANAN_RUTAN','SAKSI_KORBAN','ANTAR_BAPAS','ASESMEN','GRASI','PERUBAHAN_PIDANA','PENGAWASAN','KERJA_SOSIAL','AFTER_CARE'))
      AND CAST(strftime('%d', k.tgl_mulai) AS INTEGER) BETWEEN 28 AND 31`);
    n2831 = r2831.c;
    console.log(`  (aktif tgl_mulai hari 28-31 via SQL: ${n2831})`);
  }
  if (n2831 !== null && (DB === 'terintegrasi' || DB === 'snapshot')) cek('klien aktif tgl_mulai hari 28-31 = 194', n2831 === 194, `n=${n2831}`);
  else if (n2831 !== null) cek('fresh: klien aktif tgl_mulai hari 28-31 = 0', n2831 === 0, `n=${n2831}`);
  else console.log('  (skip 28-31: daftar API terpangkas + DB_PATH tidak di-set)');

  // ---------- §6. 0 baris hilang ----------
  console.log('== 6. 0 baris hilang ==');
  if (sql && DB === 'terintegrasi') {
    const ids = sqlAll('SELECT id FROM klien ORDER BY id').map(r => r.id).join(',');
    const md5 = createHash('md5').update(ids).digest('hex');
    cek('md5 id klien = baseline e77643475f3c141bef25bf88ce55fb20', md5 === 'e77643475f3c141bef25bf88ce55fb20', `md5=${md5}`);
    cek('jumlah klien 9691 + litmas 10865 + kedudukan 9959 (SQL langsung)',
      sql1('SELECT COUNT(*) c FROM klien').c === 9691 && sql1('SELECT COUNT(*) c FROM litmas').c === 10865 && sql1('SELECT COUNT(*) c FROM kedudukan_hukum').c === 9959,
      `klien=${sql1('SELECT COUNT(*) c FROM klien').c} litmas=${sql1('SELECT COUNT(*) c FROM litmas').c} kedudukan=${sql1('SELECT COUNT(*) c FROM kedudukan_hukum').c}`);
  } else if (DB === 'terintegrasi') {
    console.log('  (skip md5: DB_PATH tidak di-set)');
  }
  const dAkhir0 = await admin.get('/api/dashboard');
  cek('total TIDAK berubah selama uji baca', dAkhir0.ok && dAkhir0.body.totalKlien === T, `${T} -> ${dAkhir0.body.totalKlien}`);

  // ---------- §7. Regresi ----------
  console.log('== 7. Regresi ==');
  const daftar1 = await admin.get('/api/klien?limit=1');
  const target = daftar1.body.rows ? daftar1.body.rows[0] : daftar1.body[0];
  const TID = target.id;
  const sblm = await admin.get('/api/klien/' + TID);
  const statusSblm = sblm.body.status;
  const aktor = [['ADMIN_TU', admin], ['PK-dewasa', pkDewasa], ['PK-anak', pkAnak]];
  if (DB !== 'terintegrasi') aktor.push(['KEPALA', kepala], ['KASI', kasi], ['KASUBSI_REG', kasubsi]);
  for (const [nama, ak] of aktor) {
    const r = await ak.put('/api/klien/' + TID + '/status', { status: 'Pembimbingan' });
    cek(`PUT status ${nama} -> 410`, r.status === 410, `status ${r.status}`);
  }
  const rAnon = await fetch(BASE + '/api/klien/' + TID + '/status', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Selesai' }) });
  cek('PUT status tanpa login -> 401', rAnon.status === 401, `status ${rAnon.status}`);
  const ssdh = await admin.get('/api/klien/' + TID);
  cek('status tersimpan TIDAK berubah setelah PUT 410', ssdh.body.status === statusSblm, `sebelum=${statusSblm} sesudah=${ssdh.body.status}`);
  const rPKBuat = await pkDewasa.post('/api/klien', { nama: 'UJI V125 PK BUAT', kategori: 'Dewasa', jenis_program: 'PB' });
  cek('POST /api/klien oleh PK -> 403', rPKBuat.status === 403, `status ${rPKBuat.status}`);
  if (DB === 'terintegrasi' || DB === 'snapshot') {
    cek('residivis: penanda data 548 + ganda 48 (tidak berubah oleh lipatan)',
      d0.body.residivisData === 548 && d0.body.residivisGanda === 48,
      `data=${d0.body.residivisData} ganda=${d0.body.residivisGanda}`);
    // F4: Tiurma ditunjuk lewat Litmas Hendra (105577) -> 200; Amalia -> 403.
    const fT = await pkDewasa.get('/api/klien/105577');
    cek('F4 Tiurma -> Hendra 105577 detail klien 200', fT.ok && fT.body.id === 105577, `status ${fT.status}`);
    const fTk = await pkDewasa.get('/api/klien/105577/kedudukan');
    cek('F4 Tiurma -> Hendra kedudukan 200', fTk.ok, `status ${fTk.status}`);
    const fA = await pkAnak.get('/api/klien/105577');
    cek('F4 Amalia -> Hendra 105577 detail klien 403', fA.status === 403, `status ${fA.status}`);
    const fAk = await pkAnak.get('/api/klien/105577/kedudukan');
    cek('F4 Amalia -> Hendra kedudukan 403', fAk.status === 403, `status ${fAk.status}`);
    // Dashboard Ahmad (PK id 25): caseload 229, Litmas berjalan 2, jadwal hari ini 0.
    const dA = await ahmad.get('/api/dashboard');
    cek('dashboard Ahmad: caseload 229', dA.ok && dA.body.totalKlien === 229, `total=${dA.body.totalKlien}`);
    cek('dashboard Ahmad: Litmas berjalan 2', dA.ok && dA.body.litmasJalan === 2, `jalan=${dA.body.litmasJalan}`);
    cek('dashboard Ahmad: jadwal hari ini 0 (tanpa turunan jatuh tempo di caseload)',
      dA.ok && dA.body.jadwalHariIni.length === 0, `len=${(dA.body.jadwalHariIni || []).length}`);
    const agA = await ahmad.get(`/api/agenda?dari=${HARI_INI}&sampai=${HARI_INI}`);
    const turA = (Array.isArray(agA.body) ? agA.body : []).filter(x => x.turunan === 1);
    cek('agenda Ahmad hari ini: turunan 0', agA.ok && turA.length === 0, `turunan=${turA.length}`);
  }
  for (const f of ['vendor/dayjs.min.js', 'vendor/fuse.min.mjs', 'vendor/papaparse.min.js']) {
    const r = await fetch(BASE + '/' + f);
    cek(`GET /${f} 200`, r.status === 200, 'status ' + r.status);
  }
  const idx = await fetch(BASE + '/');
  cek('GET / 200 (halaman utama termuat)', idx.status === 200, 'status ' + idx.status);

  // ---------- §8. Fresh: B1 E2E + wajlap turunan (tulis, hanya DB fresh) ----------
  if (DB === 'fresh') {
    console.log('== 8. Fresh: registrasi B1 + wajlap turunan ==');
    // (a) Klien PB baru TANPA noreg lama -> belum_aktif (bukan aktif).
    const cb = await admin.post('/api/klien', { nama: 'UJI V125 B1 PB', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-01-01', tgl_mulai: '2026-01-05', tgl_akhir: '2027-01-05' });
    cek('POST /api/klien PB baru 200', cb.ok, JSON.stringify(cb.body).slice(0, 160));
    const KB1 = cb.body.id;
    const dB1 = await admin.get('/api/klien/' + KB1);
    cek('klien PB baru tanpa noreg: keaktifan belum_aktif', dB1.body.keaktifan === 'belum_aktif', `keaktifan=${dB1.body.keaktifan}`);
    // (b) Registrasi B1 SK_PB + dasar hukum -> SELESAI -> aktif.
    const reg = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', tgl_diterima: '2026-01-05', pemohon: 'Lapas Contoh', petugas_penerima: 'Admin TU', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'SK-UJI-125-001', dasar_hukum_tanggal: '2026-01-05', dasar_hukum_penerbit: 'Ditjenpas' });
    cek('POST /api/registrasi SK_PB + dasar hukum 200', reg.ok, JSON.stringify(reg.body).slice(0, 200));
    const RID = reg.body.id;
    const rLink = await admin.put('/api/registrasi/' + RID, { klien_id: KB1 });
    cek('PUT /api/registrasi/:id {klien_id} 200', rLink.ok, JSON.stringify(rLink.body).slice(0, 160));
    const rThp = await admin.put('/api/registrasi/' + RID + '/tahap', { tahap: 'SELESAI' });
    cek('PUT /api/registrasi/:id/tahap SELESAI 200', rThp.ok, JSON.stringify(rThp.body).slice(0, 160));
    const dB1b = await admin.get('/api/klien/' + KB1);
    cek('setelah B1 SELESAI berdasar hukum: keaktifan aktif', dB1b.body.keaktifan === 'aktif', `keaktifan=${dB1b.body.keaktifan}`);
    // Sebelum layanan ditugaskan: kedudukan belum tertaut ke registrasi
    // (v1.22 §3.7: registrasi.kedudukan_id diisi saat layanan ditugaskan
    // dari B1) -> terverifikasi masih 0. Itu perilaku rancangan, bukan bug.
    const dVer0 = await admin.get('/api/dashboard');
    cek('sebelum layanan ditugaskan: klienAktifTerverifikasi masih 0',
      dVer0.body.klienAktifTerverifikasi === 0, `terverifikasi=${dVer0.body.klienAktifTerverifikasi}`);
    const lay = await admin.post(`/api/klien/${KB1}/layanan`, {
      jenis_layanan: 'Pembimbingan', program: 'PB', registrasi_id: RID,
      tgl_mulai: '2026-12-01', tgl_akhir: '2027-01-05',
    });
    cek('POST /api/klien/:id/layanan (Pembimbingan dari B1) 200', lay.ok, JSON.stringify(lay.body));
    const dVer = await admin.get('/api/dashboard');
    cek('setelah layanan dari B1: klienAktifTerverifikasi naik >= 1',
      dVer.body.klienAktifTerverifikasi >= 1, `terverifikasi=${dVer.body.klienAktifTerverifikasi}`);
    const cb2 = await admin.post('/api/klien', { nama: 'UJI V125 B1 TANPA DH', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1991-02-02', tgl_mulai: '2026-01-05', tgl_akhir: '2027-01-05' });
    const KB2 = cb2.body.id;
    const reg2 = await admin.post('/api/registrasi', { jenis_masuk: 'PELIMPAHAN', tgl_diterima: '2026-01-05', pemohon: 'Bapas Contoh', petugas_penerima: 'Admin TU' });
    cek('POST /api/registrasi PELIMPAHAN tanpa dasar hukum 200', reg2.ok, JSON.stringify(reg2.body).slice(0, 160));
    const RID2 = reg2.body.id;
    await admin.put('/api/registrasi/' + RID2, { klien_id: KB2 });
    await admin.put('/api/registrasi/' + RID2 + '/tahap', { tahap: 'SELESAI' });
    const dB2 = await admin.get('/api/klien/' + KB2);
    cek('B1 SELESAI tanpa dasar_hukum_nomor: tetap belum_aktif', dB2.body.keaktifan === 'belum_aktif', `keaktifan=${dB2.body.keaktifan}`);
    // (d) Wajlap turunan: jangkar dipertahankan (tidak dirantai) + berhenti di tgl_akhir.
    const cw1 = await admin.post('/api/klien', { nama: 'UJI V125 WAJLAP 31', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-03-03', tgl_mulai: '2026-01-31', tgl_akhir: '2026-12-31' });
    const W1 = cw1.body.id;
    const rw1 = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', tgl_diterima: '2026-01-31', pemohon: 'Lapas Contoh', petugas_penerima: 'Admin TU', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'SK-UJI-125-W1', dasar_hukum_tanggal: '2026-01-31', dasar_hukum_penerbit: 'Ditjenpas' });
    await admin.put('/api/registrasi/' + rw1.body.id, { klien_id: W1 });
    await admin.put('/api/registrasi/' + rw1.body.id + '/tahap', { tahap: 'SELESAI' });
    const dW1 = await admin.get('/api/klien/' + W1);
    cek('W1 (31 Jan): aktif setelah B1', dW1.body.keaktifan === 'aktif', `keaktifan=${dW1.body.keaktifan}`);
    const agW1 = await admin.get('/api/agenda?dari=2026-02-01&sampai=2026-03-31');
    const turW1 = (Array.isArray(agW1.body) ? agW1.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31')).map(x => x.tanggal).sort();
    cek('W1: 31 Jan -> 28 Feb -> 31 Mar (jangkar dipertahankan)', JSON.stringify(turW1) === JSON.stringify(['2026-02-28', '2026-03-31']), `turunan=${JSON.stringify(turW1)}`);
    const agW1b = await admin.get('/api/agenda?dari=2027-01-01&sampai=2027-01-31');
    const turW1b = (Array.isArray(agW1b.body) ? agW1b.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31'));
    cek('W1: berhenti di tgl_akhir (tanpa turunan Jan 2027)', turW1b.length === 0, `turunan=${turW1b.length}`);
    // (e) 29 Feb 2028 -> 28 Feb 2029, lalu 29 Mar 2029 (jangkar 29 dipertahankan).
    const cw2 = await admin.post('/api/klien', { nama: 'UJI V125 WAJLAP 29FEB', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1992-04-04', tgl_mulai: '2028-02-29', tgl_akhir: '2029-12-31' });
    const W2 = cw2.body.id;
    const rw2 = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', tgl_diterima: '2028-02-29', pemohon: 'Lapas Contoh', petugas_penerima: 'Admin TU', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'SK-UJI-125-W2', dasar_hukum_tanggal: '2028-02-29', dasar_hukum_penerbit: 'Ditjenpas' });
    await admin.put('/api/registrasi/' + rw2.body.id, { klien_id: W2 });
    await admin.put('/api/registrasi/' + rw2.body.id + '/tahap', { tahap: 'SELESAI' });
    const agW2 = await admin.get('/api/agenda?dari=2029-02-01&sampai=2029-03-31');
    const turW2 = (Array.isArray(agW2.body) ? agW2.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 29FEB')).map(x => x.tanggal).sort();
    cek('W2: 29 Feb 2028 -> 28 Feb 2029 -> 29 Mar 2029', JSON.stringify(turW2) === JSON.stringify(['2029-02-28', '2029-03-29']), `turunan=${JSON.stringify(turW2)}`);
    // (f) Dedupe: manual menutupi; 'Tidak Hadir' TIDAK menutupi; catatan menutupi.
    const jmMar = await admin.post('/api/jadwal', { klien_id: W1, jenis: 'Wajib Lapor', tanggal: '2026-03-15', keterangan: 'uji dedupe manual' });
    cek('POST jadwal manual W1 Maret 200', jmMar.ok, JSON.stringify(jmMar.body).slice(0, 120));
    const agMar1 = await admin.get('/api/agenda?dari=2026-03-01&sampai=2026-03-31');
    const turMar1 = (Array.isArray(agMar1.body) ? agMar1.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31'));
    cek('dedupe: jadwal manual Maret menutupi turunan 31 Mar', turMar1.length === 0, `turunan=${turMar1.length}`);
    const upTH = await admin.put('/api/jadwal/' + jmMar.body.id, { status: 'Tidak Hadir' });
    cek('PUT jadwal -> Tidak Hadir 200', upTH.ok, JSON.stringify(upTH.body).slice(0, 120));
    const agMar2 = await admin.get('/api/agenda?dari=2026-03-01&sampai=2026-03-31');
    const turMar2 = (Array.isArray(agMar2.body) ? agMar2.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31')).map(x => x.tanggal);
    cek('dedupe: Tidak Hadir TIDAK menutupi (turunan 31 Mar muncul lagi)', JSON.stringify(turMar2) === JSON.stringify(['2026-03-31']), `turunan=${JSON.stringify(turMar2)}`);
    const jmApr = await admin.post('/api/jadwal', { klien_id: W1, jenis: 'Wajib Lapor', tanggal: '2026-04-10', keterangan: 'uji dedupe catatan', status: 'Tidak Hadir' });
    cek('POST jadwal manual April (Tidak Hadir) 200', jmApr.ok, JSON.stringify(jmApr.body).slice(0, 120));
    const agApr1 = await admin.get('/api/agenda?dari=2026-04-01&sampai=2026-04-30');
    const turApr1 = (Array.isArray(agApr1.body) ? agApr1.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31'));
    cek('dedupe: manual Tidak Hadir April belum menutupi turunan 30 Apr', turApr1.length === 1, `turunan=${turApr1.length}`);
    const cat = await admin.post('/api/catatan-bimbingan', { klien_id: W1, jadwal_id: jmApr.body.id, tanggal: '2026-04-10', catatan: 'uji dedupe catatan bimbingan' });
    cek('POST catatan-bimbingan tertaut jadwal April 200', cat.ok, JSON.stringify(cat.body).slice(0, 120));
    const agApr2 = await admin.get('/api/agenda?dari=2026-04-01&sampai=2026-04-30');
    const turApr2 = (Array.isArray(agApr2.body) ? agApr2.body : []).filter(x => x.turunan === 1 && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP 31'));
    cek('dedupe: catatan tertaut jadwal menutupi turunan 30 Apr', turApr2.length === 0, `turunan=${turApr2.length}`);
    // (g) Fallback: klien aktif tanpa tgl_mulai + jadwal Wajib Lapor terakhir -> terakhir + 1 bulan.
    const cw3 = await admin.post('/api/klien', { nama: 'UJI V125 WAJLAP TANPA MULAI', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1993-05-05', tgl_akhir: '2026-12-31' });
    const W3 = cw3.body.id;
    const rw3 = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', tgl_diterima: '2026-01-05', pemohon: 'Lapas Contoh', petugas_penerima: 'Admin TU', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'SK-UJI-125-W3', dasar_hukum_tanggal: '2026-01-05', dasar_hukum_penerbit: 'Ditjenpas' });
    await admin.put('/api/registrasi/' + rw3.body.id, { klien_id: W3 });
    await admin.put('/api/registrasi/' + rw3.body.id + '/tahap', { tahap: 'SELESAI' });
    const dW3 = await admin.get('/api/klien/' + W3);
    cek('W3 (tanpa tgl_mulai): aktif setelah B1', dW3.body.keaktifan === 'aktif', `keaktifan=${dW3.body.keaktifan}`);
    await admin.post('/api/jadwal', { klien_id: W3, jenis: 'Wajib Lapor', tanggal: '2026-05-20', keterangan: 'uji fallback' });
    const agJun = await admin.get('/api/agenda?dari=2026-06-01&sampai=2026-06-30');
    const fbJun = (Array.isArray(agJun.body) ? agJun.body : []).filter(x => x.jenis === 'Wajib Lapor Bulanan' && x.klien_nama && x.klien_nama.includes('UJI V125 WAJLAP TANPA MULAI'));
    cek('fallback: tanpa tgl_mulai + terakhir 20 Mei -> jatuh tempo 20 Jun (bukan turunan)',
      fbJun.length === 1 && fbJun[0].tanggal === '2026-06-20' && !fbJun[0].turunan,
      JSON.stringify(fbJun.map(x => ({ t: x.tanggal, tur: x.turunan }))));
    const dAkhirFresh = await admin.get('/api/dashboard');
    cek('fresh: total akhir = 8 (3 seed + 5 klien uji: B1, B1-tanpa-DH, W1, W2, W3)',
      dAkhirFresh.body.totalKlien === 8, `total=${dAkhirFresh.body.totalKlien}`);
    cek('fresh: aktif akhir = 4 (B1 + W1 + W2 + W3; B1-tanpa-DH tetap belum_aktif)',
      dAkhirFresh.body.klienAktif === 4 && dAkhirFresh.body.klienBelumAktif === 4,
      `aktif=${dAkhirFresh.body.klienAktif} belum=${dAkhirFresh.body.klienBelumAktif}`);
  }

  // ---------- §9. Rekonsiliasi di salinan (terintegrasi + DB_PATH) ----------
  if (sql && DB === 'terintegrasi') {
    console.log('== 9. Rekonsiliasi v1.25 di salinan ==');
    const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)));
    const salinan = process.env.RECON_DB || `/tmp/test-v125-recon-${process.pid}.db`;
    copyFileSync(DB_PATH, salinan);
    const jalankan = (args) => JSON.parse(execFileSync('node', [resolve(TOOLS, 'rekonsiliasi-status.mjs'), '--db', salinan, ...args, '--json'], { encoding: 'utf8' }));
    const dry1 = jalankan([]);
    console.log(`  (dry-run: akan_berubah=${dry1.akan_berubah} bebas=${dry1.bebas_murni_di_dalam_berakhir} gerbang=${dry1.gerbang_menahan.jumlah} ditolak=${dry1.ditolak_tapi_aktif.jumlah})`);
    cek('rekonsiliasi dry-run: 1081 baris berubah (bukan 613 lagi)', dry1.akan_berubah === 1081, `akan_berubah=${dry1.akan_berubah}`);
    cek('rekonsiliasi dry-run: bebas_murni di dalam berakhir = 1438', dry1.bebas_murni_di_dalam_berakhir === 1438, `bebas=${dry1.bebas_murni_di_dalam_berakhir}`);
    cek('rekonsiliasi dry-run: gerbang 0 + ditolak-aktif 0', dry1.gerbang_menahan.jumlah === 0 && dry1.ditolak_tapi_aktif.jumlah === 0,
      `gerbang=${dry1.gerbang_menahan.jumlah} ditolak=${dry1.ditolak_tapi_aktif.jumlah}`);
    const ap = jalankan(['--apply']);
    cek('rekonsiliasi --apply: diterapkan 1081 + backup dibuat', ap.diterapkan === 1081 && !!ap.backup, `diterapkan=${ap.diterapkan} backup=${ap.backup}`);
    const dry2 = jalankan([]);
    cek('rekonsiliasi idempotent: dry-run ulang = 0', dry2.akan_berubah === 0, `akan_berubah=${dry2.akan_berubah}`);
    cek('rekonsiliasi pasca-apply: Pembimbingan 2121 / Selesai 7020 / Litmas 550',
      dry2.distribusi_tersimpan.Pembimbingan === 2121 && dry2.distribusi_tersimpan.Selesai === 7020 && dry2.distribusi_tersimpan.Litmas === 550,
      JSON.stringify(dry2.distribusi_tersimpan));
  } else {
    console.log('== 9. (dilewati: rekonsiliasi salinan butuh DB_PATH + DB terintegrasi) ==');
  }

  console.log(`\n== HASIL v1.25 (${DB}): ${lulus} lulus, ${gagal} gagal ==`);
  if (sql) sql.close();
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('UJI CRASH:', e); process.exit(1); });
