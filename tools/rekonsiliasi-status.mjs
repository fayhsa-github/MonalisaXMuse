// Rekonsiliasi status tersimpan klien ke derivasi keaktifan — Monalisa v1.24.
//
// Keputusan Fayhsa 11 Des 2026 12:37 WIB: status klien HANYA Aktif atau
// Berakhir dan berubah OTOMATIS. Sejak v1.24, tampilan/hitungan memakai
// derivasi (keaktifan) dan TIDAK PERNAH status tersimpan — skrip ini hanya
// menyelaraskan kolom `klien.status` (cermin data) supaya tidak basi dan
// menyesatkan bila dibaca langsung dari database.
//
// Pemetaan derivasi -> status tersimpan (kosakata lama dipertahankan supaya
// tidak merusak pembaca lama: gerbang k.status<>'Selesai' di klienAktifSQL,
// pengakhiran, dan impor):
//   aktif       -> 'Pembimbingan'
//   berakhir    -> 'Selesai'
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

// --- Fragmen derivasi, disalin verbatim dari server.js (v1.22 §2.1/§2.5) ---
// Bila server.js berubah, salin ulang dari sana. Jangan mengubah di sini saja.
const PROGRAM_PASCA_V122 = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'CMK', 'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PELAYANAN_RUTAN', 'SAKSI_KORBAN', 'ANTAR_BAPAS', 'ASESMEN', 'GRASI', 'PERUBAHAN_PIDANA', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE'];
const sqlInList = (arr) => arr.map(v => `'${v}'`).join(',');
const idMatchSQL = (col, expr) => `(${col} IN (CAST(${expr} AS TEXT), CAST(${expr} AS TEXT)||'.0'))`;
const klienMatchSQL = (kh, k) => idMatchSQL(kh + '.klien_id', k + '.id');
const pascaTurunanSQL = (kh) => `(EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=${kh}.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'') OR ${kh}.program IN (${sqlInList(PROGRAM_PASCA_V122)}))`;
const pascaProgramSajaSQL = (kh) => `(${kh}.program IN (${sqlInList(PROGRAM_PASCA_V122)}))`;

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
    const adaKedCol = adaReg && !!db.prepare(`PRAGMA table_info(registrasi)`).all().find(c => c.name === 'kedudukan_id');
    const pasca = (adaReg && adaKedCol) ? pascaTurunanSQL : pascaProgramSajaSQL;
    const aktifSQL = (k) => `EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND kh.status='Aktif' AND ${k}.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${pasca('kh')})`;
    const pernahSQL = (k) => `EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND ${pasca('kh')})`;
    const adaLitmasSQL = (k) => `EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0'))`;

    const total = db.prepare('SELECT COUNT(*) c FROM klien').get().c;
    const distribusi = db.prepare('SELECT status, COUNT(*) c FROM klien GROUP BY status ORDER BY c DESC').all();
    const silang = db.prepare(`SELECT k.status AS s,
      CASE WHEN ${aktifSQL('k')} THEN 'aktif' WHEN ${pernahSQL('k')} THEN 'berakhir' ELSE 'belum_aktif' END AS keaktifan,
      COUNT(*) c FROM klien k GROUP BY k.status, keaktifan ORDER BY k.status, keaktifan`).all();

    // Rencana per klien (dihitung sekali, dipakai dry-run dan --apply).
    const rencana = db.prepare(`SELECT k.id, k.nama, k.status AS lama,
      CASE WHEN ${aktifSQL('k')} THEN 'aktif' WHEN ${pernahSQL('k')} THEN 'berakhir' ELSE 'belum_aktif' END AS keaktifan,
      ${adaLitmasSQL('k')} AS ada_litmas FROM klien k`).all();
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
    const gerbang = db.prepare(`SELECT k.id, k.nama FROM klien k WHERE k.status='Selesai' AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', 'k')} AND kh.status='Aktif' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${pasca('kh')}) ORDER BY k.id`).all();
    const ditolakAktif = db.prepare(`SELECT k.id, k.nama FROM klien k WHERE k.status='Ditolak' AND ${aktifSQL('k')} ORDER BY k.id`).all();

    const laporan = {
      db: dbPath, total, mode: apply ? 'APPLY' : 'DRY-RUN',
      distribusi_tersimpan: Object.fromEntries(distribusi.map(r => [String(r.status), r.c])),
      silang_tersimpan_x_turunan: silang.map(r => ({ tersimpan: r.s, keaktifan: r.keaktifan, jumlah: r.c })),
      akan_berubah: berubah.length,
      per_perubahan: Object.fromEntries(Object.entries(perPerubahan).map(([k, v]) => [k, { jumlah: v.length, contoh_id: v.slice(0, 5).map(x => x.id) }])),
      gerbang_menahan: { jumlah: gerbang.length, id: gerbang.map(g => g.id), catatan: 'tersimpan Selesai tapi kedudukan Aktif PASCA masih terbuka — gerbang k.status<>\'Selesai\' menahan jadi berakhir; tutup kedudukan perlu verifikasi manusia, bukan skrip ini' },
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
    console.log(`== Rekonsiliasi status tersimpan -> derivasi (v1.24) ==`);
    console.log(`DB: ${dbPath} (${laporan.mode}) — total klien: ${total}`);
    console.log(`-- distribusi status tersimpan --`);
    for (const r of distribusi) console.log(`  ${JSON.stringify(r.status)}: ${r.c}`);
    console.log(`-- status tersimpan x keaktifan turunan --`);
    for (const r of silang) console.log(`  ${JSON.stringify(r.s)} x ${r.keaktifan}: ${r.c}`);
    console.log(`-- rencana perubahan: ${berubah.length} baris --`);
    for (const [k, v] of Object.entries(perPerubahan))
      console.log(`  ${k}: ${v.length} (contoh id: ${v.slice(0, 5).map(x => x.id).join(', ')})`);
    console.log(`-- perlu verifikasi manusia (TIDAK diubah skrip ini) --`);
    console.log(`  gerbang menahan (Selesai tersimpan + kedudukan Aktif PASCA terbuka): ${gerbang.length}${gerbang.length ? ' — id: ' + gerbang.map(g => g.id).join(', ') : ''}`);
    console.log(`  Ditolak tersimpan tapi turunan aktif: ${ditolakAktif.length}${ditolakAktif.length ? ' — id: ' + ditolakAktif.map(g => g.id).join(', ') : ''}`);
    if (apply) console.log(`DITERAPKAN: ${laporan.diterapkan} baris. Backup: ${laporan.backup}. Nilai tersimpan di luar kosakata: ${laporan.sisa_nilai_tersimpan_di_luar_kosakata}.`);
    else console.log(`DRY-RUN: tidak ada yang ditulis. Tambah --apply untuk menerapkan (backup dibuat dulu).`);
  } finally {
    db.close();
  }
}
main();
