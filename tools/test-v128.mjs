// Uji v1.28 — pembimbingan hanya dari Litmas Diversi/PB/CB/CMB (aturan
// Fayhsa 12 Des 2026 04:15 WIB, Opsi A: gerbang noreg v1.25 tetap,
// whitelist program kedudukan Aktif) + REVISI koreksi Fayhsa 12 Des
// 2026 14:23/14:37 WIB: Berakhir pembimbingan hanya yang pernah
// di-assign layanan pembimbingan; riwayat hanya Asimilasi/Pengawasan/
// Mutasi -> Bebas Murni (ekspirasi lewat) atau Belum aktif.
// Jalankan: node tools/test-v128.mjs   (server harus sudah jalan di BASE)
// Env: BASE (default http://localhost:3128), DB (terintegrasi|fresh),
//   REF_DATE (tanggal acuan tetap untuk gate SQL, default 2026-12-12),
//   UJI_PASS (default 'uji12345', di-set di salinan uji), ADMIN_PASS (default 'admin123', seed admin),
//   DB_PATH (salinan DB uji untuk cek SQL langsung + rekonsiliasi;
//     rekonsiliasi diuji pada SALINAN dari DB_PATH di /tmp).
// Gate utama: delta REVISI vs v1.28 pra-revisi pada REF_DATE yang sama
// (Aktif 0 / Berakhir -72 / Belum Aktif +72; pembimbingan-berakhir
// -301, Bebas Murni +229) + PENAJAMAN 14:40 (non-reintegrasi keluar:
// Berakhir -658 / Belum -1.632 / Litmas saja +2.290) di DB terintegrasi.
// Angka absolut API hanya dikunci bila hari jalan = REF_DATE (drift Q7).
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE || 'http://localhost:3128';
const DB = process.env.DB || 'terintegrasi';
const REF = process.env.REF_DATE || '2026-12-12';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const DB_PATH = process.env.DB_PATH || '';
const HARI_INI = new Date().toISOString().slice(0, 10);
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
  async req(method, path, body) {
    const h = { Cookie: this.cookie };
    let b;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  put(p, b) { return this.req('PUT', p, b); }
}

// ---- Predikat SQL INDEPENDEN (dari rancangan, bukan salinan server.js) ----
const sqlIn = (a) => a.map(v => `'${v}'`).join(',');
const KODE_PEMB = ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH'];
const PROGRAM_PASCA = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'CMK', 'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PELAYANAN_RUTAN', 'SAKSI_KORBAN', 'ANTAR_BAPAS', 'ASESMEN', 'GRASI', 'PERUBAHAN_PIDANA', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE'];
const kodeSQL = (k) => `(CASE WHEN INSTR(TRIM(${k}.no_register_lama),'.')>0 THEN UPPER(TRIM(SUBSTR(TRIM(${k}.no_register_lama),1,INSTR(TRIM(${k}.no_register_lama),'.')-1))) ELSE UPPER(TRIM(COALESCE(${k}.no_register_lama,''))) END)`;
const idMatch = (col, expr) => `(${col} IN (CAST(${expr} AS TEXT), CAST(${expr} AS TEXT)||'.0'))`;
const b1Ada = `EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=kh.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'')`;
const pascaSQL = `((${b1Ada}) OR kh.program IN (${sqlIn(PROGRAM_PASCA)}))`;
const episodeSQL = (denganDiversi = true) => denganDiversi
  ? `(kh.program IN ('PB','CB','CMB') OR (kh.program='DIVERSI' AND ${b1Ada}))`
  : `(kh.program IN ('PB','CB','CMB'))`;
const terdaftar125 = (k) => `((${k}.no_register_lama IS NOT NULL AND TRIM(${k}.no_register_lama)<>'') AND ${kodeSQL(k)} IN (${sqlIn(KODE_PEMB)}) OR EXISTS (SELECT 1 FROM registrasi r WHERE ${idMatch('r.klien_id', k + '.id')} AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>''))`;
const terdaftar128 = (k) => `((${k}.no_register_lama IS NOT NULL AND TRIM(${k}.no_register_lama)<>'') AND ${kodeSQL(k)} IN (${sqlIn(KODE_PEMB)}) OR EXISTS (SELECT 1 FROM registrasi r JOIN kedudukan_hukum khb ON khb.id=r.kedudukan_id WHERE ${idMatch('r.klien_id', k + '.id')} AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'' AND khb.program IN ('PB','CB','CMB','DIVERSI')))`;
const aktifSQL = (terdaftar, episode) => (k) => `(${terdaftar(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${idMatch('kh.klien_id', k + '.id')} AND kh.status='Aktif' AND ${k}.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= '${REF}') AND ${episode}))`;
const aktif125 = aktifSQL(terdaftar125, pascaSQL);
const aktif128 = aktifSQL(terdaftar128, episodeSQL(true));
const aktif128TanpaDiversi = aktifSQL(terdaftar128, episodeSQL(false));
const bebasSQL = (terdaftar) => (k) => `(NOT (${terdaftar(k)}) AND (SELECT CASE WHEN MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END)=1 AND MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) < '${REF}' THEN 1 ELSE 0 END FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')) = 1)`;
// REVISI v1.28 — pernah dibimbing = terdaftar + pernah episode
// pembimbingan (status apa pun); bebas murni bergerbang belum-pernah.
const pernah128 = (k) => `(${terdaftar128(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${idMatch('kh.klien_id', k + '.id')} AND ${episodeSQL(true)}))`;
const bebas128 = (k) => `(NOT (${pernah128(k)}) AND (SELECT CASE WHEN MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END)=1 AND MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) < '${REF}' THEN 1 ELSE 0 END FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')) = 1)`;
// PENAJAMAN 14:40 — jalur reintegrasi (ASUMSI: PB/CB/CMB/ASIMILASI
// termasuk varian pihak ketiga + DIVERSI).
const JENIS_JALUR = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI_PIHAK3', 'DIVERSI'];
const jalur128 = (k) => `(${pernah128(k)} OR EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND l.jenis_litmas IN (${sqlIn(JENIS_JALUR)})))`;
const bebasPenajaman = (k) => `(${jalur128(k)} AND ${bebas128(k)})`;

const admin = new Klien();
const tiurma = new Klien();
const amalia = new Klien();
const ahmad = new Klien();

async function main() {
  console.log(`== v1.28 — DB=${DB} BASE=${BASE} REF_DATE=${REF} hari_ini=${HARI_INI} ==`);
  if (DB === 'terintegrasi') {
    await admin.login('admin', ADMIN_PASS); // seed ADMIN_TU (global); fayhsa di DB ini PK
    await tiurma.login('tiurma.herliwaty', UJI_PASS);
    await amalia.login('amalia.lathifah', UJI_PASS);
    await ahmad.login('ahmad.saipulloh', UJI_PASS);
  } else {
    await admin.login('admin', 'admin123');
  }

  // ---------- §1. Gate SQL: delta pada REF_DATE tetap ----------
  let sql = null;
  if (DB_PATH && existsSync(DB_PATH)) {
    sql = new DatabaseSync(DB_PATH, { readOnly: true });
    const q1 = (q) => sql.prepare(q).get().c;
    console.log('== 1. Gate SQL delta v1.25 -> v1.28 @ REF_DATE ==');
    const hitung = (aktif, terdaftar) => ({
      aktif: q1(`SELECT COUNT(*) c FROM klien k WHERE ${aktif('k')}`),
      pembBerakhir: q1(`SELECT COUNT(*) c FROM klien k WHERE ${terdaftar('k')} AND NOT (${aktif('k')})`),
      bebas: q1(`SELECT COUNT(*) c FROM klien k WHERE ${bebasSQL(terdaftar)('k')}`),
      terdaftar: q1(`SELECT COUNT(*) c FROM klien k WHERE ${terdaftar('k')}`),
    });
    const h125 = hitung(aktif125, terdaftar125);
    const h128 = hitung(aktif128, terdaftar128); // pra-revisi
    const hRev = {
      aktif: h128.aktif,
      pembBerakhir: q1(`SELECT COUNT(*) c FROM klien k WHERE ${pernah128('k')} AND NOT (${aktif128('k')})`),
      bebas: q1(`SELECT COUNT(*) c FROM klien k WHERE ${bebas128('k')}`),
      terdaftar: h128.terdaftar,
      pernah: q1(`SELECT COUNT(*) c FROM klien k WHERE ${pernah128('k')}`),
    };
    const total = q1(`SELECT COUNT(*) c FROM klien`);
    const berakhir125 = h125.pembBerakhir + h125.bebas;
    const berakhir128 = h128.pembBerakhir + h128.bebas;
    const berakhirRev = hRev.pembBerakhir + hRev.bebas;
    const belum125 = total - h125.aktif - berakhir125;
    const belum128 = total - h128.aktif - berakhir128;
    const belumRev = total - hRev.aktif - berakhirRev;
    const hPen = {
      aktif: hRev.aktif, pembBerakhir: hRev.pembBerakhir,
      bebas: q1(`SELECT COUNT(*) c FROM klien k WHERE ${bebasPenajaman('k')}`),
      belum: q1(`SELECT COUNT(*) c FROM klien k WHERE ${jalur128('k')} AND NOT (${pernah128('k')}) AND NOT (${bebasPenajaman('k')})`),
      litmasSaja: q1(`SELECT COUNT(*) c FROM klien k WHERE NOT (${jalur128('k')})`),
    };
    const berakhirPen = hPen.pembBerakhir + hPen.bebas;
    console.log(`  (v1.25 aktif=${h125.aktif} berakhir=${berakhir125} belum=${belum125}; v1.28 pra-revisi aktif=${h128.aktif} berakhir=${berakhir128} belum=${belum128}; REVISI aktif=${hRev.aktif} berakhir=${berakhirRev} belum=${belumRev}; PENAJAMAN aktif=${hPen.aktif} berakhir=${berakhirPen} belum=${hPen.belum} litmas_saja=${hPen.litmasSaja}; total=${total})`);
    if (DB === 'terintegrasi') {
      cek('delta Aktif vs v1.25 -63', h128.aktif - h125.aktif === -63, `${h125.aktif}->${h128.aktif}`);
      cek('delta REVISI vs pra-revisi: Aktif 0', hRev.aktif - h128.aktif === 0, `${h128.aktif}->${hRev.aktif}`);
      cek('delta REVISI vs pra-revisi: Berakhir -72', berakhirRev - berakhir128 === -72, `${berakhir128}->${berakhirRev}`);
      cek('delta REVISI vs pra-revisi: Belum Aktif +72', belumRev - belum128 === 72, `${belum128}->${belumRev}`);
      cek('delta REVISI: pembimbingan-berakhir -301, Bebas Murni +229',
        hRev.pembBerakhir - h128.pembBerakhir === -301 && hRev.bebas - h128.bebas === 229,
        `${h128.pembBerakhir}->${hRev.pembBerakhir}, ${h128.bebas}->${hRev.bebas}`);
      cek('terdaftar tetap 5300 (gerbang noreg tidak berubah)', hRev.terdaftar === 5300 && h125.terdaftar === 5300, `${h125.terdaftar}/${hRev.terdaftar}`);
      cek('delta PENAJAMAN vs REVISI: Berakhir -658 / Belum -1632 / Litmas saja +2290',
        berakhirPen - berakhirRev === -658 && hPen.belum - belumRev === -1632 && hPen.litmasSaja === 2290,
        `${berakhirRev}->${berakhirPen}, ${belumRev}->${hPen.belum}, saja=${hPen.litmasSaja}`);
      cek('partisi PENAJAMAN rekonsiliasi total',
        hPen.aktif + berakhirPen + hPen.belum + hPen.litmasSaja === total,
        `${hPen.aktif}+${berakhirPen}+${hPen.belum}+${hPen.litmasSaja} vs ${total}`);
      if (REF === '2026-12-12') {
        cek('absolut PENAJAMAN @2026-12-12: 2057/3952/1392/2290 total 9691',
          hPen.aktif === 2057 && berakhirPen === 3952 && hPen.belum === 1392 && hPen.litmasSaja === 2290 && total === 9691,
          `${hPen.aktif}/${berakhirPen}/${hPen.belum}/${hPen.litmasSaja}/${total}`);
        cek('pembimbingan-berakhir 2942, bebas murni 1010, pernah dibimbing 4999',
          hPen.pembBerakhir === 2942 && hPen.bebas === 1010 && hRev.pernah === 4999,
          `${hPen.pembBerakhir}/${hPen.bebas}/${hRev.pernah}`);
      }
      // 63 gugur per program kedudukan Aktif
      const gugur = sql.prepare(`SELECT kh.program AS program, COUNT(DISTINCT k.id) c FROM klien k
        JOIN kedudukan_hukum kh ON ${idMatch('kh.klien_id', 'k.id')}
        WHERE ${aktif125('k')} AND NOT (${aktif128('k')}) AND kh.status='Aktif'
          AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= '${REF}')
        GROUP BY kh.program`).all();
      const gMap = Object.fromEntries(gugur.map(r => [r.program, r.c]));
      console.log(`  (gugur per program: ${JSON.stringify(gMap)})`);
      cek('63 gugur = Asimilasi 61 + Pengawasan 1 + Mutasi 1',
        gMap.ASIMILASI === 61 && gMap.PENGAWASAN === 1 && gMap.MUTASI === 1 && Object.keys(gMap).length === 3,
        JSON.stringify(gMap));
      // Kaki Diversi 0 dampak
      const tanpaDiv = q1(`SELECT COUNT(*) c FROM klien k WHERE ${aktif128TanpaDiversi('k')}`);
      cek('whitelist {PB,CB,CMB} = {PB,CB,CMB,DIVERSI} (kaki Diversi 0 dampak)', tanpaDiv === h128.aktif, `${tanpaDiv} vs ${h128.aktif}`);
      // Aktif per kategori
      const kat = sql.prepare(`SELECT k.kategori AS kategori, COUNT(*) c FROM klien k WHERE ${aktif128('k')} GROUP BY k.kategori`).all();
      const katMap = Object.fromEntries(kat.map(r => [r.kategori, r.c]));
      if (REF === '2026-12-12') cek('Aktif Anak 3 / Dewasa 2054', katMap.Anak === 3 && katMap.Dewasa === 2054, JSON.stringify(katMap));
      // Wajlap tanpa tgl_mulai (SQL)
      const ttm = q1(`SELECT COUNT(*) c FROM klien k WHERE ${aktif128('k')} AND (k.tgl_mulai IS NULL OR TRIM(k.tgl_mulai)='')`);
      if (REF === '2026-12-12') cek('aktif tanpa tgl_mulai 416 (v1.25: 422)', ttm === 416, `c=${ttm}`);
      // 0 baris hilang: md5 id klien + jumlah baris tabel inti
      const ids = sql.prepare(`SELECT id FROM klien ORDER BY id`).all().map(r => r.id).join(',');
      const md5 = createHash('md5').update(ids).digest('hex');
      console.log(`  (md5 id klien: ${md5}; litmas=${q1('SELECT COUNT(*) c FROM litmas')} kedudukan=${q1('SELECT COUNT(*) c FROM kedudukan_hukum')} jadwal=${q1('SELECT COUNT(*) c FROM jadwal')})`);
      cek('total klien 9691 (0 baris hilang)', total === 9691, `total=${total}`);
    }
  } else {
    console.log('  (DB_PATH kosong — gate SQL dilewati)');
  }

  // ---------- §2. API: dashboard = laporan = peta = daftar ----------
  console.log('== 2. API konsistensi angka ==');
  const d0 = await admin.get('/api/dashboard');
  cek('dashboard 200', d0.ok, `status ${d0.status}`);
  const T = d0.body.totalKlien, A = d0.body.klienAktif, B = d0.body.klienBerakhir;
  const PB = d0.body.klienPembimbinganBerakhir, BM = d0.body.klienBebasMurni, BA = d0.body.klienBelumAktif, LS = d0.body.klienLitmasSaja;
  console.log(`  (dashboard total=${T} aktif=${A} berakhir=${B} pemb=${PB} bebas=${BM} belum=${BA} litmas_saja=${LS} terverifikasi=${d0.body.klienAktifTerverifikasi} litmasJalan=${d0.body.litmasJalan} tanpaTglMulai=${d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah} residivis=${d0.body.residivisData}+${d0.body.residivisGanda})`);
  cek('aktif+berakhir+belum+litmas_saja = total', A + B + BA + LS === T, `${A}+${B}+${BA}+${LS} vs ${T}`);
  cek('berakhir = pembimbingan-berakhir + bebas murni', B === PB + BM, `${B} vs ${PB}+${BM}`);
  if (DB === 'terintegrasi' && HARI_INI === REF && REF === '2026-12-12') {
    cek('dashboard absolut PENAJAMAN 9691/2057/3952/1392/2290', T === 9691 && A === 2057 && B === 3952 && BA === 1392 && LS === 2290, `${T}/${A}/${B}/${BA}/${LS}`);
    cek('dashboard pemb 2942 bebas 1010', PB === 2942 && BM === 1010, `${PB}/${BM}`);
    cek('aktif terverifikasi 0 (data lama)', d0.body.klienAktifTerverifikasi === 0, `c=${d0.body.klienAktifTerverifikasi}`);
    cek('litmasJalan 9', d0.body.litmasJalan === 9, `c=${d0.body.litmasJalan}`);
    cek('wajlapTanpaTglMulai 416', d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah === 416, JSON.stringify(d0.body.wajlapTanpaTglMulai && d0.body.wajlapTanpaTglMulai.jumlah));
    cek('residivis 548 + 48 tidak berubah', d0.body.residivisData === 548 && d0.body.residivisGanda === 48, `${d0.body.residivisData}/${d0.body.residivisGanda}`);
    const pk = d0.body.perKategori || {};
    console.log(`  (perKategori: ${JSON.stringify(pk)})`);
  }
  const lap = await admin.get('/api/laporan?bulan=2026-12');
  cek('laporan = dashboard', lap.ok && lap.body.klienAktif === A && lap.body.klienBerakhir === B && lap.body.klienPembimbinganBerakhir === PB && lap.body.klienBebasMurni === BM && lap.body.klienBelumAktif === BA && lap.body.klienLitmasSaja === LS,
    JSON.stringify({ a: lap.body.klienAktif, b: lap.body.klienBerakhir, pb: lap.body.klienPembimbinganBerakhir, bm: lap.body.klienBebasMurni, ba: lap.body.klienBelumAktif, ls: lap.body.klienLitmasSaja }));
  const peta = await admin.get('/api/peta-sebaran');
  cek('peta berakhir/bebas/belum/litmas_saja = dashboard', peta.ok && peta.body.berakhir === B && peta.body.bebas_murni === BM && peta.body.belum_aktif === BA && peta.body.litmas_saja === LS,
    JSON.stringify({ b: peta.body.berakhir, bm: peta.body.bebas_murni, ba: peta.body.belum_aktif, ls: peta.body.litmas_saja }));
  let jmlK = 0;
  for (const k of ['aktif', 'berakhir', 'belum_aktif', 'litmas_saja']) {
    const r = await admin.get(`/api/klien?limit=1&keaktifan=${k}`);
    cek(`?keaktifan=${k} 200`, r.ok, `status ${r.status}`);
    jmlK += r.body.total || 0;
    const harap = k === 'aktif' ? A : k === 'berakhir' ? B : k === 'belum_aktif' ? BA : LS;
    cek(`?keaktifan=${k} total = dashboard (${harap})`, r.body.total === harap, `total=${r.body.total}`);
  }
  cek('?keaktifan= jumlah = total', jmlK === T, `${jmlK} vs ${T}`);
  const rb = await admin.get('/api/klien?limit=1&keaktifan=berakhir&bebas_murni=1');
  cek('?bebas_murni=1 = sub-hitungan dashboard', rb.ok && rb.body.total === BM, `total=${rb.body.total} vs ${BM}`);
  const ttmApi = await admin.get('/api/klien?limit=1&tanpa_tgl_mulai=1');
  cek('?tanpa_tgl_mulai=1 = wajlapTanpaTglMulai dashboard', ttmApi.ok && d0.body.wajlapTanpaTglMulai && ttmApi.body.total === d0.body.wajlapTanpaTglMulai.jumlah,
    `total=${ttmApi.body.total}`);
  const bj = await admin.get('/api/litmas?limit=1&berjalan=1&tahun=semua');
  if (DB === 'terintegrasi') cek('?berjalan=1 Litmas = 9', bj.ok && bj.body.total === 9, `total=${bj.body.total}`);
  // Agenda hari REF: turunan wajlap jatuh tempo
  if (DB === 'terintegrasi' && HARI_INI === REF) {
    const ag = await admin.get(`/api/agenda?dari=${REF}&sampai=${REF}`);
    const tur = (Array.isArray(ag.body) ? ag.body : []).filter(x => x.turunan === 1);
    console.log(`  (agenda ${REF}: turunan=${tur.length})`);
    if (REF === '2026-12-12') cek('agenda turunan jatuh tempo 12 Des = 46 (v1.25: 52)', tur.length === 46, `turunan=${tur.length}`);
    const kunci = tur.map(x => `${x.ref_id}|${String(x.tanggal).slice(0, 7)}`);
    cek('agenda turunan tanpa (klien,bulan) ganda', new Set(kunci).size === kunci.length, `${kunci.length} item`);
  }

  // ---------- §3. Ground-truth ----------
  if (DB === 'terintegrasi') {
    console.log('== 3. Ground-truth ==');
    const kasus = [
      [101447, 'litmas_saja', 'PENAJAMAN Tjhia Iwan Junardi (Litmas Asesmen) -> Layanan Litmas saja'],
      [100335, 'belum_aktif', 'REVISI+PENAJAMAN Rizy Ramadhan (Litmas Diversi) -> Belum aktif'],
      [105222, 'litmas_saja', 'PENAJAMAN Ir Azhar Ibrahim (Litmas Antar Bapas) -> Layanan Litmas saja'],
      [105543, 'aktif', 'TETAP Aktif Yasin Hambali (PB)'],
      [103017, 'berakhir', 'TETAP Berakhir Putri Sri Wahyuni (drift Q7, pernah PB)'],
    ];
    for (const [id, harap, nama] of kasus) {
      const r = await admin.get(`/api/klien/${id}`);
      cek(`${nama} -> ${harap}`, r.ok && r.body.keaktifan === harap, `keaktifan=${r.body && r.body.keaktifan} status=${r.status}`);
    }
    // Joko: cari via noreg REG-2026-21804010051
    if (sql) {
      const joko = sql.prepare(`SELECT id FROM klien WHERE no_registrasi='REG-2026-21804010051'`).get();
      if (joko) {
        const r = await admin.get(`/api/klien/${joko.id}`);
        cek('TETAP Belum Aktif Joko Soro Mulyadi', r.ok && r.body.keaktifan === 'belum_aktif', `keaktifan=${r.body && r.body.keaktifan}`);
      } else cek('Joko ditemukan di DB', false, 'no_registrasi tidak ketemu');
      // Profil 360: kedudukan ASIMILASI gugur tetap tahap PASCA, is_aktif_baru 0
      const tj = await admin.get('/api/klien/101447');
      const ked = (tj.body.kedudukan || []).filter(x => x.program === 'ASIMILASI' && x.status === 'Aktif');
      cek('Profil 360 Tjhia: kedudukan ASIMILASI Aktif ada', ked.length >= 1, `n=${ked.length}`);
      if (ked.length) {
        cek('tahap turunan tetap PASCA_AJUDIKASI', ked[0].tahap_turunan === 'PASCA_AJUDIKASI', ked[0].tahap_turunan);
        cek('is_aktif_baru 0 (episode gugur)', ked[0].is_aktif_baru === 0, `v=${ked[0].is_aktif_baru}`);
      }
      // Daftar Klien: baris Tjhia litmas_saja (non-reintegrasi),
      // kedudukan_aktif null; Rizy belum_aktif flag bebas 0.
      const cari = await admin.get('/api/klien?limit=5&q=' + encodeURIComponent('Tjhia Iwan Junardi'));
      const baris = (cari.body.rows || []).find(x => x.id === 101447);
      cek('Daftar Klien Tjhia: litmas_saja + bebas_murni 0 + kedudukan_aktif null',
        !!baris && baris.keaktifan === 'litmas_saja' && baris.bebas_murni === 0 && !baris.kedudukan_aktif,
        JSON.stringify(baris && { k: baris.keaktifan, bm: baris.bebas_murni, ked: baris.kedudukan_aktif }));
      const cari2 = await admin.get('/api/klien?limit=5&q=' + encodeURIComponent('Muhammad Rizy Ramadhan'));
      const baris2 = (cari2.body.rows || []).find(x => x.id === 100335);
      cek('Daftar Klien Rizy: belum_aktif + bebas_murni 0',
        !!baris2 && baris2.keaktifan === 'belum_aktif' && baris2.bebas_murni === 0,
        JSON.stringify(baris2 && { k: baris2.keaktifan, bm: baris2.bebas_murni }));
    }
  }

  // ---------- §4. Regresi ----------
  console.log('== 4. Regresi ==');
  if (DB === 'terintegrasi') {
    // F4: Tiurma (PK Litmas Hendra 105577) 200, Amalia 403
    const f4a = await tiurma.get('/api/klien/105577');
    cek('F4 Tiurma -> Hendra 200', f4a.status === 200, `status=${f4a.status}`);
    const f4b = await amalia.get('/api/klien/105577');
    cek('F4 Amalia -> Hendra 403', f4b.status === 403, `status=${f4b.status}`);
    // Scope PK: dashboard Ahmad konsisten internal
    const dA = await ahmad.get('/api/dashboard');
    cek('dashboard Ahmad 200 + jumlah konsisten',
      dA.ok && dA.body.klienAktif + dA.body.klienBerakhir + dA.body.klienBelumAktif + dA.body.klienLitmasSaja === dA.body.totalKlien,
      JSON.stringify({ t: dA.body.totalKlien, a: dA.body.klienAktif, b: dA.body.klienBerakhir, ba: dA.body.klienBelumAktif, ls: dA.body.klienLitmasSaja }));
    const kA = await ahmad.get('/api/klien?limit=1&keaktifan=aktif');
    cek('Ahmad ?keaktifan=aktif = dashboard Ahmad', kA.ok && kA.body.total === dA.body.klienAktif, `${kA.body.total} vs ${dA.body.klienAktif}`);
  }
  const put = await admin.put('/api/klien/101447/status', { status: 'Pembimbingan' });
  cek('PUT status tetap 410', put.status === 410, `status=${put.status}`);

  // ---------- §5. Rekonsiliasi v1.28 pada salinan ----------
  if (DB_PATH && existsSync(DB_PATH) && DB === 'terintegrasi') {
    console.log('== 5. Rekonsiliasi v1.28 (salinan DB_PATH) ==');
    const reconDb = `/tmp/recon-v128-${process.pid}.db`;
    copyFileSync(DB_PATH, reconDb);
    const jalan = (args) => JSON.parse(execFileSync('node', [resolve(__dirname, 'rekonsiliasi-status.mjs'), '--db', reconDb, '--json', ...args], { encoding: 'utf8' }));
    const dry = jalan([]);
    console.log(`  (dry-run akan_berubah=${dry.akan_berubah} per=${JSON.stringify(Object.fromEntries(Object.entries(dry.per_perubahan).map(([k, v]) => [k, v.jumlah])))} gerbang=${dry.gerbang_menahan.jumlah} ditolak=${dry.ditolak_tapi_aktif.jumlah})`);
    // DB_PATH salinan uji sudah diterapkan v1.25 -> harap 63 (hari REF):
    // REVISI+PENAJAMAN: 55 Pembimbingan->Selesai + 4 ->Litmas + 4
    // ->Registrasi.
    if (HARI_INI === REF) {
      cek('dry-run rekonsiliasi REVISI+PENAJAMAN v1.28 = 63', dry.akan_berubah === 63, `c=${dry.akan_berubah}`);
      cek('55 Pembimbingan -> Selesai + 4 -> Litmas + 4 -> Registrasi',
        dry.per_perubahan['Pembimbingan -> Selesai'] && dry.per_perubahan['Pembimbingan -> Selesai'].jumlah === 55
        && dry.per_perubahan['Pembimbingan -> Litmas'] && dry.per_perubahan['Pembimbingan -> Litmas'].jumlah === 4
        && dry.per_perubahan['Pembimbingan -> Registrasi'] && dry.per_perubahan['Pembimbingan -> Registrasi'].jumlah === 4
        && Object.keys(dry.per_perubahan).length === 3,
        JSON.stringify(dry.per_perubahan));
      cek('rekonsiliasi litmas_saja 2290', dry.litmas_saja === 2290, `c=${dry.litmas_saja}`);
    }
    cek('gerbang menahan 0 + ditolak-aktif 0', dry.gerbang_menahan.jumlah === 0 && dry.ditolak_tapi_aktif.jumlah === 0,
      `${dry.gerbang_menahan.jumlah}/${dry.ditolak_tapi_aktif.jumlah}`);
    const app = jalan(['--apply']);
    cek('--apply menerapkan sejumlah dry-run', app.diterapkan === dry.akan_berubah, `${app.diterapkan} vs ${dry.akan_berubah}`);
    const dry2 = jalan([]);
    cek('dry-run ulang 0 (idempotent)', dry2.akan_berubah === 0, `c=${dry2.akan_berubah}`);
  }

  if (sql) sql.close();
  console.log(`\n== HASIL v1.28: ${lulus} lulus, ${gagal} gagal ==`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
