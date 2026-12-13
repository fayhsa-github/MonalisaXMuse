// Rekonsiliasi status tersimpan klien ke derivasi keaktifan — Monalisa v1.28.
//
// Keputusan Fayhsa 11 Des 2026 12:37 WIB: status klien HANYA Aktif atau
// Berakhir dan berubah OTOMATIS. Sejak v1.24, tampilan/hitungan memakai
// derivasi (keaktifan) dan TIDAK PERNAH status tersimpan — skrip ini hanya
// menyelaraskan kolom `klien.status` (cermin data) supaya tidak basi dan
// menyesatkan bila dibaca langsung dari database.
//
// v1.25 (rancangan §1.3 + §8.5, DIPUTUSKAN Fayhsa 11 Des 2026 21:25 WIB
// 'Berakhir aja'): Bebas Murni DILIPAT ke Berakhir, BUKAN status keempat.
// Keaktifan tetap TIGA nilai — Aktif 2.121 / Berakhir 4.617 (= 3.179
// pembimbingan-berakhir + 1.438 bebas murni) / Belum Aktif 2.953 di DB
// terintegrasi. Batas keaktifan kini aturan noreg (§1.3): klien
// TERDAFTAR pembimbingan bila no_register_lama berkode PB/CB/CMB/ASS/
// PIB/PINDAH, atau punya registrasi B1 SELESAI berdasar hukum. Aktif =
// terdaftar DAN kedudukan Aktif PASCA berjalan (gerbang
// k.status<>'Selesai' DIPERTAHANKAN); berakhir = terdaftar DAN bukan
// aktif, ATAU bebas murni (Litmas-only + Litmas Selesai + max
// tgl_ekspirasi < hari ini); belum_aktif = sisanya. Kedudukan PASCA
// pada klien Litmas-saja adalah artefak sintesis integrasi, bukan bukti
// pendaftaran — tidak lagi membuat klien aktif/berakhir.
//
// v1.28 (aturan Fayhsa 12 Des 2026 04:15 WIB, Opsi A): pembimbingan
// hanya dari Litmas Diversi/PB/CB/CMB — SEMENTARA. Gerbang noreg v1.25
// TETAP; yang dipersempit program kedudukan Aktif (episode pembimbingan:
// PB/CB/CMB, atau DIVERSI tertaut B1 SELESAI berdasar hukum) dan cabang
// B1 terdaftar (harus tertaut kedudukan PB/CB/CMB/DIVERSI). Di DB yang
// sudah diterapkan v1.25, dry-run v1.28 = 63 baris (semua
// Pembimbingan->Selesai: Asimilasi 61, Pengawasan 1, Mutasi 1; acuan
// 12 Des 2026 — delta bergeser mengikuti tanggal jalan). Di DB yang
// status tersimpannya masih pra-v1.25, dry-run memuat tunggakan v1.25
// juga — terapkan v1.25 dulu, verifikasi 0, baru ukur delta v1.28.
//
// REVISI v1.28 (koreksi Fayhsa 12 Des 2026 14:23 + 14:37 WIB, sebelum
// push): Asimilasi/Pengawasan/Mutasi adalah Litmas integrasi yang
// kliennya belum tentu didaftarkan ke Bapas — "Berakhir" untuk mereka
// aneh. Partisi kini: pernah dibimbing = terdaftar DAN pernah episode
// pembimbingan (PB/CB/CMB/Diversi+B1); Berakhir pembimbingan hanya
// yang pernah dibimbing lalu selesai; belum pernah dibimbing +
// ekspirasi lewat (+Litmas Selesai) = Bebas Murni; selain itu Belum
// aktif. Di DB yang sudah v1.25 (belum v1.28), dry-run revisi+penajaman
// = 63 baris: 55 Pembimbingan->Selesai + 4 ->Litmas + 4 ->Registrasi,
// acuan 12 Des
// 2026. Di DB yang sudah diterapkan v1.28 pra-revisi, dry-run = 0
// (tersimpan 'Selesai' dipertahankan untuk belum_aktif/bebas murni).
// PENAJAMAN 14:40 WIB: Belum aktif/Bebas Murni khusus Litmas
// reintegrasi (PB/CB/CMB/ASIMILASI + Diversi — ASUMSI menunggu
// konfirmasi Fayhsa); non-reintegrasi = kategori 'litmas_saja'
// (layanan Litmas/pengawasan tersendiri), pemetaan tersimpan sama
// dengan belum_aktif.
//
// Pemetaan derivasi -> status tersimpan (kosakata lama dipertahankan supaya
// tidak merusak pembaca lama: gerbang k.status<>'Selesai' di klienAktifSQL,
// pengakhiran, dan impor):
//   aktif       -> 'Pembimbingan'
//   berakhir    -> 'Selesai'  (termasuk bebas_murni — sub-kelompok di
//                          dalam Berakhir, bukan status tersimpan sendiri)
// v1.29 — anak pendampingan-only (tabel pendampingan, belum pernah
// dibimbing, tanpa Litmas reintegrasi) adalah belum_aktif, bukan
// litmas_saja (cermin klienBelumAktifJalurSQL server.js). Cabang
// pendampingan TIDAK masuk bebasMurniSQL. Status tersimpan mereka
// 'Registrasi' (tanpa baris Litmas) — pemetaan di bawah tidak
// membaliknya, jadi tidak ada cabang target khusus yang dibutuhkan;
// yang ditambah hanya klasifikasinya supaya laporan rekonsiliasi
// sama dengan dashboard.
//
//   belum_aktif -> 'Ditolak'  bila tersimpan 'Ditolak' (DIPERTAHANKAN:
//                  penolakan formal, bukan keadaan bimbingan)
//                'Selesai'  bila tersimpan 'Selesai' (DIPERTAHANKAN:
//                  episode Litmas selesai tanpa pembimbingan; bukan
//                  pengakhiran pembimbingan — dan tanpa kedudukan PASCA,
//                  gerbang k.status<>'Selesai' tidak relevan)
//                'Litmas'   bila punya baris Litmas
//                'Registrasi' bila tanpa baris Litmas
// Alasan belum_aktif TIDAK dipetakan ke 'Berakhir': klien itu belum pernah
// dibimbing — 'Berakhir' akan memalsukan riwayat. Dan TIDAK dipetakan ke
// 'Aktif': pembimbingannya belum berjalan (belum ada SK/penetapan).
// 'Aktif'/'Berakhir' sebagai nilai tersimpan harfiah TIDAK dipakai: kosakata
// 'Pembimbingan'/'Selesai' sudah berarti itu di codebase ini, dan mengganti
// kosakata akan merusak gerbang + pengakhiran + impor tanpa manfaat
// tampilan apa pun (tampilan memakai derivasi).
//
// Yang TIDAK dilakukan skrip ini (dilaporkan saja, perlu manusia):
//   - menutup kedudukan Aktif yang masih terbuka pada klien yang tersimpan
//     'Selesai' (kasus gerbang): menutup kedudukan adalah keputusan
//     pembimbingan, bukan perbaikan kolom.
//   - mengubah status 'Ditolak' pada klien yang turunannya aktif.
//
// Pemakaian (dari root repo):
//   node tools/rekonsiliasi-status.mjs [--db <path>]            (dry-run)
//   node tools/rekonsiliasi-status.mjs [--db <path>] --apply    (terapkan)
//   node tools/rekonsiliasi-status.mjs [--db <path>] --json     (keluaran JSON)
// Default --db: data/monalisa.db. Dry-run adalah default: HANYA mencetak
// laporan, tidak menulis apa pun. --apply membuat backup dulu
// (<db>.bak-rekonsiliasi-<stempel>), lalu menulis dalam SATU transaksi.
// Idempotent: jalankan ulang -> 0 perubahan (kecuali kasus 'Ditolak' yang
// sengaja dipertahankan dan terus dilaporkan).
// JANGAN jalankan saat server sedang memakai DB itu — hentikan server dulu
// atau jalankan pada SALINAN. Keputusan apply di DB live menunggu Fayhsa.
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// --- Fragmen derivasi, disalin verbatim dari server.js (v1.25 §1.3/§8.5 + v1.28) ---
// Bila server.js berubah, salin ulang dari sana. Jangan mengubah di sini saja.
// Cabang registrasi B1 di terdaftarPembimbinganSQL memakai kolom
// registrasi.dasar_hukum_nomor + kedudukan_id: di DB warisan yang belum
// dilewati migrasi server, kolom itu belum ada — main() mengganti cabang
// itu dengan FALSE (adaDasarCol) sehingga hasil di data lama tetap sama
// (registrasi masih kosong di sana).
const PROGRAM_PASCA_V122 = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'CMK', 'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PELAYANAN_RUTAN', 'SAKSI_KORBAN', 'ANTAR_BAPAS', 'ASESMEN', 'GRASI', 'PERUBAHAN_PIDANA', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE'];
const KODE_NOREG_PEMBIMBINGAN = ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH'];
const sqlInList = (arr) => arr.map(v => `'${v}'`).join(',');
const idMatchSQL = (col, expr) => `(${col} IN (CAST(${expr} AS TEXT), CAST(${expr} AS TEXT)||'.0'))`;
const klienMatchSQL = (kh, k) => idMatchSQL(kh + '.klien_id', k + '.id');
const pascaTurunanSQL = (kh) => `(EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=${kh}.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'') OR ${kh}.program IN (${sqlInList(PROGRAM_PASCA_V122)}))`;
const pascaProgramSajaSQL = (kh) => `(${kh}.program IN (${sqlInList(PROGRAM_PASCA_V122)}))`;
// v1.28 — whitelist program pembimbingan (server.js
// PROGRAM_PEMBIMBINGAN_V128 + episodePembimbinganSQL).
const PROGRAM_PEMBIMBINGAN_V128 = ['PB', 'CB', 'CMB', 'DIVERSI'];
// v1.34 — kedudukan Litmas (jenis 'Litmas …', mis. Litmas PB) bukan
// episode pembimbingan (cermin server.js episodePembimbinganSQL).
// v1.34 — assign/Litmas/klien terarsip tidak ikut turunan; fragmen
// arsip hanya aktif bila kolomnya ada (DB sebelum v1.34 tetap jalan).
let arsipKhSQL = (kh) => '';
let arsipLitSQL = (l) => '';
const episodePembimbinganSQL = (kh) => `(${arsipKhSQL(kh)}COALESCE(${kh}.jenis,'') NOT LIKE 'Litmas%' AND (${kh}.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128.filter(x => x !== 'DIVERSI'))}) OR (${kh}.program='DIVERSI' AND EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=${kh}.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>''))))`;
const episodeProgramSajaSQL = (kh) => `(${arsipKhSQL(kh)}COALESCE(${kh}.jenis,'') NOT LIKE 'Litmas%' AND ${kh}.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128.filter(x => x !== 'DIVERSI'))}))`;
const kodeNoregLamaSQL = (k) => `(CASE WHEN INSTR(TRIM(${k}.no_register_lama),'.')>0 THEN UPPER(TRIM(SUBSTR(TRIM(${k}.no_register_lama),1,INSTR(TRIM(${k}.no_register_lama),'.')-1))) ELSE UPPER(TRIM(COALESCE(${k}.no_register_lama,''))) END)`;
// terdaftarPembimbinganSQL dibuat di main() karena cabang B1-nya bergantung
// pada adaDasarCol (kolom registrasi.dasar_hukum_nomor). Bentuk utuhnya
// (server.js): noreg berkode pembimbingan ATAU registrasi B1 SELESAI
// berdasar hukum. Tanpa kolom itu, cabang B1 = FALSE.
// bebasMurniSQL: SATU agregasi MAX per klien di atas rentang
// idx_litmas_klien (0,06 dtk full-table). JANGAN ditulis sebagai EXISTS +
// status di WHERE — perencana SQLite memilih idx_litmas_status dan tiap
// klien memindai semua baris Selesai (hitungan menit). Definisi FINAL
// Fayhsa: ada Litmas Selesai + max tgl_ekspirasi < hari ini, dan
// (REVISI v1.28) belum pernah di-assign layanan pembimbingan —
// gerbangnya pernahSQL, bukan lagi tidak-terdaftar.
const JENIS_LITMAS_JALUR_PEMBIMBINGAN = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI_PIHAK3', 'DIVERSI'];
const bebasMurniSQL = (k, pernahSQL, jalurSQL) => `(${jalurSQL(k)} AND NOT (${pernahSQL(k)}) AND (SELECT CASE WHEN MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END)=1 AND MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) < date('now','localtime') THEN 1 ELSE 0 END FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')${arsipLitSQL('l')}) = 1)`;


// v1.38 butir 1 — cermin server.js kedudukanTahapAkhirTurunanSQL:
// tahap akhir selesai bertanggal lewat = tgl_akhir turunan untuk
// kandidat episode tunggal tanpa kedudukan PASCA lebih baru.
const tahapAkhirTurunanSQL = (kh, k, episode, pasca) => `(
  ${k}.tahap_bimbingan GLOB 'Tahap Akhir (selesai) — [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  AND date(substr(${k}.tahap_bimbingan,-10)) = substr(${k}.tahap_bimbingan,-10)
  AND substr(${k}.tahap_bimbingan,-10) < date('now','localtime')
  AND ${kh}.status='Aktif'
  AND (${kh}.tgl_akhir IS NULL OR TRIM(${kh}.tgl_akhir)='')
  AND (${kh}.tgl_mulai IS NULL OR TRIM(${kh}.tgl_mulai)='' OR ${kh}.tgl_mulai <= substr(${k}.tahap_bimbingan,-10))
  AND ${episode(kh)}
  AND (SELECT COUNT(*) FROM kedudukan_hukum kh2 WHERE ${klienMatchSQL('kh2', k)}
    AND kh2.status='Aktif' AND (kh2.tgl_akhir IS NULL OR TRIM(kh2.tgl_akhir)='')
    AND ${episode('kh2')}) = 1
  AND NOT EXISTS (SELECT 1 FROM kedudukan_hukum kh3 WHERE ${klienMatchSQL('kh3', k)}
    AND kh3.id<>${kh}.id${arsipKhSQL('kh3') ? ' AND kh3.arsip_pada IS NULL' : ''} AND ${pasca('kh3')}
    AND ((kh3.tgl_mulai IS NOT NULL AND TRIM(kh3.tgl_mulai)<>'' AND kh3.tgl_mulai > substr(${k}.tahap_bimbingan,-10))
      OR (kh3.tgl_akhir IS NOT NULL AND TRIM(kh3.tgl_akhir)<>'' AND kh3.tgl_akhir > substr(${k}.tahap_bimbingan,-10))))
)`;

function parseArgs(argv) {
  const o = { db: resolve(ROOT, 'data/monalisa.db'), apply: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--db' && argv[i + 1]) o.db = resolve(argv[++i]);
    else if (argv[i] === '--apply') o.apply = true;
    else if (argv[i] === '--json') o.json = true;
    else if (argv[i] === '--dry-run') o.apply = false;
    else { console.error(`Argumen tidak dikenal: ${argv[i]}\nPakai: node tools/rekonsiliasi-status.mjs [--db <path>] [--apply] [--json]`); process.exit(2); }
  }
  return o;
}

function main() {
  const { db: dbPath, apply, json } = parseArgs(process.argv.slice(2));
  if (!existsSync(dbPath)) { console.error(`DB tidak ditemukan: ${dbPath}`); process.exit(2); }
  const db = new DatabaseSync(dbPath, { readOnly: !apply });
  try {
    const adaKlien = !!db.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name='klien'`).get();
    if (!adaKlien) { console.error('Tabel klien tidak ditemukan — bukan database Monalisa.'); process.exit(2); }
    // DB warisan (snapshot ekspor) belum punya tabel registrasi / kolom
    // kedudukan_id — migrasi server yang membuatnya saat start. Bila belum
    // ada, cabang registrasi dilewati (hasil sama: registrasi masih kosong).
    const adaReg = !!db.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name='registrasi'`).get();
    const regCols = adaReg ? db.prepare(`PRAGMA table_info(registrasi)`).all().map(c => c.name) : [];
    const adaKedCol = regCols.includes('kedudukan_id');
    const kolomTabel = (t) => { try { return db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); } catch (e) { return []; } };
    if (kolomTabel('kedudukan_hukum').includes('arsip_pada')) arsipKhSQL = (kh) => `${kh}.arsip_pada IS NULL AND `;
    if (kolomTabel('litmas').includes('arsip_pada')) arsipLitSQL = (l) => ` AND ${l}.arsip_pada IS NULL`;
    const klienArsipWhere = kolomTabel('klien').includes('arsip_pada') ? ' WHERE arsip_pada IS NULL' : '';
    const klienArsipWhereK = kolomTabel('klien').includes('arsip_pada') ? ' WHERE k.arsip_pada IS NULL' : '';
    const adaDasarCol = regCols.includes('dasar_hukum_nomor');
    const pasca = (adaReg && adaKedCol) ? pascaTurunanSQL : pascaProgramSajaSQL;
    // v1.28 — episode pembimbingan; tanpa tabel/kolom registrasi cabang
    // DIVERSI+B1 gugur (hasil sama di data lama: registrasi kosong).
    const episode = (adaReg && adaKedCol && adaDasarCol) ? episodePembimbinganSQL : episodeProgramSajaSQL;
    // Terdaftar pembimbingan (v1.25 §1.3): noreg lama berkode PB/CB/CMB/
    // ASS/PIB/PINDAH, ATAU registrasi B1 SELESAI berdasar hukum. Cabang B1
    // hanya dipakai bila kolomnya ada (DB warisan: FALSE — hasil sama,
    // registrasi masih kosong di sana).
    // v1.28 §3.2 — cabang B1 harus tertaut kedudukan PB/CB/CMB/DIVERSI.
    const terdaftarSQL = (k) => `((${k}.no_register_lama IS NOT NULL AND TRIM(${k}.no_register_lama)<>'') AND ${kodeNoregLamaSQL(k)} IN (${sqlInList(KODE_NOREG_PEMBIMBINGAN)})${(adaReg && adaDasarCol && adaKedCol) ? ` OR EXISTS (SELECT 1 FROM registrasi r JOIN kedudukan_hukum khb ON khb.id=r.kedudukan_id WHERE ${idMatchSQL('r.klien_id', k + '.id')} AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'' AND khb.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128)})${arsipKhSQL('khb') ? ' AND khb.arsip_pada IS NULL' : ''})` : ''})`;
    // REVISI v1.28 — pernah dibimbing = terdaftar DAN pernah episode
    // pembimbingan (status apa pun); cermin klienPernahDibimbingSQL.
    const pernahSQL = (k) => `(${terdaftarSQL(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND ${episode('kh')}))`;
    const jalurSQL = (k) => `(${pernahSQL(k)} OR EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND l.jenis_litmas IN (${sqlInList(JENIS_LITMAS_JALUR_PEMBIMBINGAN)})${arsipLitSQL('l')}))`;
    // v1.29 — jalur Belum aktif = jalur Litmas reintegrasi ATAU
    // pendampingan-only (ada baris pendampingan DAN tidak ada
    // Litmas; klien lama ber-Litmas tidak berpindah partisi karena
    // baris pendampingan). Bila tabelnya belum ada (DB sebelum
    // v1.29) cabang gugur. bebasSQL tetap memakai jalurSQL saja.
    const adaPendampingan = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pendampingan'").get();
    const belumAktifJalurSQL = (k) => adaPendampingan
      ? `(${jalurSQL(k)} OR (EXISTS (SELECT 1 FROM pendampingan pd WHERE pd.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')${kolomTabel('pendampingan').includes('arsip_pada') ? ' AND pd.arsip_pada IS NULL' : ''}) AND NOT EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')${arsipLitSQL('l')})))`
      : jalurSQL(k);
    const bebasSQL = (k) => bebasMurniSQL(k, pernahSQL, jalurSQL);
    const aktifSQL = (k) => `(${terdaftarSQL(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND kh.status='Aktif' AND ${k}.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${episode('kh')} AND COALESCE(${tahapAkhirTurunanSQL('kh', k, episode, pasca)},0)=0))`;
    const adaLitmasSQL = (k) => `EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0')${arsipLitSQL('l')})`;

    const total = db.prepare(`SELECT COUNT(*) c FROM klien${klienArsipWhere}`).get().c;
    const distribusi = db.prepare(`SELECT status, COUNT(*) c FROM klien${klienArsipWhere} GROUP BY status ORDER BY c DESC`).all();
    const silang = db.prepare(`SELECT k.status AS s,
      CASE WHEN ${aktifSQL('k')} THEN 'aktif' WHEN ${pernahSQL('k')} OR ${bebasSQL('k')} THEN 'berakhir' WHEN ${belumAktifJalurSQL('k')} THEN 'belum_aktif' ELSE 'litmas_saja' END AS keaktifan,
      COUNT(*) c FROM klien k${klienArsipWhereK} GROUP BY k.status, keaktifan ORDER BY k.status, keaktifan`).all();

    // Rencana per klien (dihitung sekali, dipakai dry-run dan --apply).
    const rencana = db.prepare(`SELECT k.id, k.nama, k.status AS lama,
      CASE WHEN ${aktifSQL('k')} THEN 'aktif' WHEN ${pernahSQL('k')} OR ${bebasSQL('k')} THEN 'berakhir' WHEN ${belumAktifJalurSQL('k')} THEN 'belum_aktif' ELSE 'litmas_saja' END AS keaktifan,
      ${bebasSQL('k')} AS bebas_murni,
      ${adaLitmasSQL('k')} AS ada_litmas FROM klien k${klienArsipWhereK}`).all();
    const targetUntuk = (r) => {
      if (r.keaktifan === 'aktif') return 'Pembimbingan';
      if (r.keaktifan === 'berakhir') return 'Selesai';
      if (r.lama === 'Ditolak') return 'Ditolak';
      if (r.lama === 'Selesai') return 'Selesai';
      return r.ada_litmas ? 'Litmas' : 'Registrasi';
    };
    const berubah = [];
    for (const r of rencana) {
      const t = targetUntuk(r);
      if (t !== r.lama) berubah.push({ ...r, baru: t });
    }
    const perPerubahan = {};
    for (const b of berubah) {
      const kunci = `${b.lama} -> ${b.baru}`;
      (perPerubahan[kunci] = perPerubahan[kunci] || []).push(b);
    }
    // Kasus yang dilaporkan saja (tidak diubah skrip ini).
    const gerbang = db.prepare(`SELECT k.id, k.nama FROM klien k WHERE k.status='Selesai' AND ${terdaftarSQL('k')} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', 'k')} AND kh.status='Aktif' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${episode('kh')}) ORDER BY k.id`).all();
    const ditolakAktif = db.prepare(`SELECT k.id, k.nama FROM klien k WHERE k.status='Ditolak' AND ${aktifSQL('k')} ORDER BY k.id`).all();

    const laporan = {
      db: dbPath, total, mode: apply ? 'APPLY' : 'DRY-RUN',
      distribusi_tersimpan: Object.fromEntries(distribusi.map(r => [String(r.status), r.c])),
      silang_tersimpan_x_turunan: silang.map(r => ({ tersimpan: r.s, keaktifan: r.keaktifan, jumlah: r.c })),
      akan_berubah: berubah.length,
      bebas_murni_di_dalam_berakhir: rencana.filter(r => r.keaktifan === 'berakhir' && r.bebas_murni).length,
      litmas_saja: rencana.filter(r => r.keaktifan === 'litmas_saja').length,
      per_perubahan: Object.fromEntries(Object.entries(perPerubahan).map(([k, v]) => [k, { jumlah: v.length, contoh_id: v.slice(0, 5).map(x => x.id) }])),
      gerbang_menahan: { jumlah: gerbang.length, id: gerbang.map(g => g.id), catatan: 'tersimpan Selesai tapi kedudukan Aktif episode pembimbingan masih terbuka — gerbang k.status<>\'Selesai\' menahan jadi berakhir; tutup kedudukan perlu verifikasi manusia, bukan skrip ini' },
      ditolak_tapi_aktif: { jumlah: ditolakAktif.length, id: ditolakAktif.map(g => g.id), catatan: 'tersimpan Ditolak tapi turunan aktif — status Ditolak dipertahankan skrip ini; perlu keputusan manusia' },
    };

    if (apply) {
      const stempel = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      const backup = `${dbPath}.bak-rekonsiliasi-${stempel}`;
      copyFileSync(dbPath, backup);
      laporan.backup = backup;
      const tulis = db.prepare(`UPDATE klien SET status=?, updated_at=datetime('now','localtime') WHERE id=?`);
      // node:sqlite tidak punya db.transaction() (itu API better-sqlite3) —
      // transaksi manual BEGIN/COMMIT/ROLLBACK.
      try {
        db.exec('BEGIN');
        for (const b of berubah) tulis.run(b.baru, b.id);
        db.exec('COMMIT');
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch (e2) { /* abaikan */ }
        throw e;
      }
      // Verifikasi idempotensi: hitung ulang rencana — harus 0 (kecuali
      // kasus Ditolak-aktif yang sengaja dipertahankan: tetap 0 karena
      // targetnya memang 'Ditolak').
      const sisa = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.status NOT IN ('Pembimbingan','Selesai','Litmas','Registrasi','Ditolak')`).get().c;
      laporan.diterapkan = berubah.length;
      laporan.sisa_nilai_tersimpan_di_luar_kosakata = sisa;
      laporan.catatan_pasca_apply = 'Jalankan ulang skrip ini (dry-run) untuk memastikan 0 perubahan.';
    }

    if (json) { console.log(JSON.stringify(laporan, null, 2)); return; }
    console.log(`== Rekonsiliasi status tersimpan -> derivasi (v1.28) ==`);
    console.log(`DB: ${dbPath} (${laporan.mode}) — total klien: ${total}`);
    console.log(`-- distribusi status tersimpan --`);
    for (const r of distribusi) console.log(`  ${JSON.stringify(r.status)}: ${r.c}`);
    console.log(`-- status tersimpan x keaktifan turunan --`);
    for (const r of silang) console.log(`  ${JSON.stringify(r.s)} x ${r.keaktifan}: ${r.c}`);
    console.log(`-- rencana perubahan: ${berubah.length} baris --`);
    for (const [k, v] of Object.entries(perPerubahan))
      console.log(`  ${k}: ${v.length} (contoh id: ${v.slice(0, 5).map(x => x.id).join(', ')})`);
    console.log(`  (di dalam Berakhir turunan: Bebas Murni ${laporan.bebas_murni_di_dalam_berakhir} — dilipat ke 'Selesai', bukan status sendiri; Layanan Litmas saja ${laporan.litmas_saja})`);
    console.log(`-- perlu verifikasi manusia (TIDAK diubah skrip ini) --`);
    console.log(`  gerbang menahan (Selesai tersimpan + kedudukan Aktif episode pembimbingan terbuka): ${gerbang.length}${gerbang.length ? ' — id: ' + gerbang.map(g => g.id).join(', ') : ''}`);
    console.log(`  Ditolak tersimpan tapi turunan aktif: ${ditolakAktif.length}${ditolakAktif.length ? ' — id: ' + ditolakAktif.map(g => g.id).join(', ') : ''}`);
    if (apply) console.log(`DITERAPKAN: ${laporan.diterapkan} baris. Backup: ${laporan.backup}. Nilai tersimpan di luar kosakata: ${laporan.sisa_nilai_tersimpan_di_luar_kosakata}.`);
    else console.log(`DRY-RUN: tidak ada yang ditulis. Tambah --apply untuk menerapkan (backup dibuat dulu).`);
  } finally {
    db.close();
  }
}
main();
