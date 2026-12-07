// ============================================================================
// MONALISA — Normalisasi Data Klien (skrip sekali-jalan)
// Dibuat: 7 Des 2026 atas permintaan Fayhsa, dari hasil audit kualitas data
//   (laporan: ~/workspace/laporan-kualitas-data-klien-monalisa.md).
//
// APA YANG DIPERBAIKI (hanya tabel `klien`, tidak mengubah arti data):
//   R1  tempat_lahir : rapikan spasi, samakan ejaan (Jakarta/jakarta/JAKARTA
//       -> Jakarta), betulkan 9 typo yang sudah pasti (Tanggerang -> Tangerang,
//       Jakata -> Jakarta, Grobokan/Gorobogan/Grobongan -> Grobogan,
//       Tebing Tingg/Tebingtinggi -> Tebing Tinggi, Sukabmi -> Sukabumi,
//       Tengerang -> Tangerang), buang nilai sampah (-, #N/A, #ERROR!, FALSE,
//       angka saja -> dikosongkan).
//   R2  nama         : rapikan spasi di ujung / spasi ganda (isi nama TIDAK diubah).
//   R3  pendidikan_terakhir : nilai 'FALSE' -> dikosongkan.
//   R4  pekerjaan    : nilai 'LAIN' -> 'Lain-lain'.
//   R5  penjamin_hubungan   : nilai 'IRT' -> 'Ibu Rumah Tangga'.
//   R6  tanggal aneh : HANYA DILAPORKAN, tidak diubah (tgl_akhir < tgl_mulai
//       atau tgl_lahir mustahil) — butuh cek manual, mesin tidak boleh menebak.
//
// APA YANG TIDAK DIUBAH SKRIP INI:
//   - Nama duplikat (80 nama) & 39 baris Data Perlu Perbaikan -> dicek manual
//     lewat layar Data Perlu Perbaikan di Monalisa (salah gabung = menyatukan
//     dua orang berbeda).
//   - NIK / kewarganegaraan / no HP yang kosong -> datanya memang tidak ada di
//     file sumber; dilengkapi bertahap dari berkas klien / saat wajib lapor.
//   - pk_id & asesmen_risiko yang kosong -> kemungkinan by design, bukan data hilang.
//
// CARA PAKAI (dari dalam folder monalisa, di PowerShell/terminal):
//   node tools/normalisasi-data-klien.js --dry-run
//       -> hanya menampilkan APA yang akan diubah, TIDAK menulis apa-apa.
//   node tools/normalisasi-data-klien.js --apply
//       -> membuat backup dulu (data/monalisa.db.bak-YYYYMMDD-HHmmss),
//          lalu menulis perubahan dalam satu transaksi.
//   node tools/normalisasi-data-klien.js --apply "D:\jalan\lain\monalisa.db"
//       -> pakai file database lain (default: data/monalisa.db).
//
// Skrip ini idempotent: dijalankan dua kali, jalankan kedua tidak mengubah
// apa-apa lagi (0 perubahan). Butuh Node 22+ (pakai node:sqlite bawaan).
// ============================================================================
'use strict';

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const dryRun = !apply;
const dbArg = args.find((a) => !a.startsWith('--'));
const dbPath = dbArg || path.join('data', 'monalisa.db');

const TYPO_MAP = {
  tanggerang: 'Tangerang',
  tengerang: 'Tangerang',
  jakata: 'Jakarta',
  grobokan: 'Grobogan',
  gorobogan: 'Grobogan',
  grobongan: 'Grobogan',
  'tebing tingg': 'Tebing Tinggi',
  tebingtinggi: 'Tebing Tinggi',
  sukabmi: 'Sukabumi',
};
const SAMPAH = new Set(['-', '#n/a', '#error!', 'false']);

function titleCaseWord(w) {
  // Kapitalisasi tiap bagian kata (dipisah '-'), sisanya huruf kecil.
  // Kata berawalan bukan huruf (mis. '50') dibiarkan apa adanya.
  return w
    .split('-')
    .map((part) => {
      if (!part || !/[A-Za-z]/.test(part[0])) return part;
      return part[0].toUpperCase() + part.slice(1).toLowerCase();
    })
    .join('-');
}

function normalisasiTempatLahir(v) {
  if (v === null || v === undefined) return { nilai: null, berubah: false };
  let s = String(v);
  // 1. Samakan tanda hubung Unicode (‐-‒–—) jadi '-', rapikan spasi.
  s = s.replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, '-');
  s = s.replace(/\s+/g, ' ').trim();
  // 2. Spasi setelah koma ('Maringgai,Lampung' -> 'Maringgai, Lampung'),
  //    buang koma di ujung ('Jakarta,' -> 'Jakarta').
  s = s.replace(/,(\S)/g, ', $1').replace(/,+\s*$/, '').trim();
  if (s === '') return { nilai: null, berubah: v !== '' && v !== null };
  // 3. Nilai sampah -> kosongkan.
  if (SAMPAH.has(s.toLowerCase()) || /^\d+$/.test(s)) {
    return { nilai: null, berubah: true };
  }
  // 4. Typo yang sudah pasti.
  const kunci = s.toLowerCase();
  if (TYPO_MAP[kunci]) {
    return { nilai: TYPO_MAP[kunci], berubah: TYPO_MAP[kunci] !== s };
  }
  // 5. Title Case.
  const hasil = s.split(' ').map(titleCaseWord).join(' ');
  return { nilai: hasil, berubah: hasil !== s };
}

function rapikanSpasi(v) {
  if (v === null || v === undefined) return { nilai: v, berubah: false };
  const s = String(v).replace(/\s+/g, ' ').trim();
  return { nilai: s, berubah: s !== String(v) };
}

function main() {
  if (!fs.existsSync(dbPath)) {
    console.error(`\nERROR: file database tidak ditemukan: ${dbPath}`);
    console.error('Jalankan dari dalam folder monalisa, atau beri path database:');
    console.error('  node tools/normalisasi-data-klien.js --dry-run "D:\\jalan\\monalisa.db"\n');
    process.exit(1);
  }

  const db = new DatabaseSync(dbPath, dryRun ? { readOnly: true } : {});
  try {
    const tabel = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='klien'"
    ).get();
    if (!tabel) {
      console.error(`\nERROR: ${dbPath} bukan database Monalisa (tabel 'klien' tidak ada).\n`);
      process.exit(1);
    }
    const kolom = new Set(
      db.prepare('PRAGMA table_info(klien)').all().map((c) => c.name)
    );
    const wajib = ['nama', 'tempat_lahir'];
    for (const k of wajib) {
      if (!kolom.has(k)) {
        console.error(`\nERROR: kolom '${k}' tidak ada di tabel klien — skrip berhenti (tidak ada yang diubah).`);
        console.error('Beri tahu Sayang bila ini muncul; kemungkinan struktur database berbeda.\n');
        process.exit(1);
      }
    }
    const opsional = ['tgl_lahir', 'tgl_mulai', 'tgl_akhir', 'pendidikan_terakhir', 'pekerjaan', 'penjamin_hubungan'];
    const hilang = opsional.filter((k) => !kolom.has(k));
    if (hilang.length) {
      console.log(`PERINGATAN: kolom tidak ada, aturannya dilewati: ${hilang.join(', ')}`);
    }

    const total = db.prepare('SELECT COUNT(*) c FROM klien').get().c;
    console.log(`\nDatabase: ${dbPath}`);
    console.log(`Total baris klien: ${total}`);
    console.log(`Mode: ${dryRun ? 'DRY-RUN (tidak menulis apa-apa)' : 'APPLY (menulis + backup dulu)'}\n`);

    // --- Kumpulkan rencana perubahan ---
    const rencana = { R1: [], R2: [], R3: [], R4: [], R5: [] }; // {id, lama, baru}
    const anomali = []; // R6: laporan saja
    const rows = db.prepare(
      'SELECT id, nama, tempat_lahir, tgl_lahir, tgl_mulai, tgl_akhir,' +
      ' pendidikan_terakhir, pekerjaan, penjamin_hubungan, no_registrasi FROM klien'
    ).all();
    const hariIni = new Date().toISOString().slice(0, 10);

    for (const r of rows) {
      const t = normalisasiTempatLahir(r.tempat_lahir);
      if (t.berubah) rencana.R1.push({ id: r.id, lama: r.tempat_lahir, baru: t.nilai });

      const n = rapikanSpasi(r.nama);
      if (n.berubah) rencana.R2.push({ id: r.id, lama: r.nama, baru: n.nilai });

      if (kolom.has('pendidikan_terakhir') && r.pendidikan_terakhir !== null) {
        const p = String(r.pendidikan_terakhir).trim();
        if (p.toLowerCase() === 'false') {
          rencana.R3.push({ id: r.id, lama: r.pendidikan_terakhir, baru: null });
        }
      }
      if (kolom.has('pekerjaan') && r.pekerjaan !== null) {
        const p = String(r.pekerjaan).trim();
        if (p.toLowerCase() === 'lain') {
          rencana.R4.push({ id: r.id, lama: r.pekerjaan, baru: 'Lain-lain' });
        }
      }
      if (kolom.has('penjamin_hubungan') && r.penjamin_hubungan !== null) {
        const p = String(r.penjamin_hubungan).trim();
        if (p.toLowerCase() === 'irt') {
          rencana.R5.push({ id: r.id, lama: r.penjamin_hubungan, baru: 'Ibu Rumah Tangga' });
        }
      }
      const tl = (r.tgl_lahir || '').trim();
      const tm = (r.tgl_mulai || '').trim();
      const ta = (r.tgl_akhir || '').trim();
      if ((tl && (tl > hariIni || tl < '1900-01-01')) || (tm && ta && ta < tm)) {
        anomali.push({ id: r.id, nama: r.nama, no_registrasi: r.no_registrasi, tgl_lahir: tl, tgl_mulai: tm, tgl_akhir: ta });
      }
    }

    const label = {
      R1: 'tempat_lahir diseragamkan',
      R2: 'nama dirapikan spasinya',
      R3: "pendidikan 'FALSE' dikosongkan",
      R4: "pekerjaan 'LAIN' -> 'Lain-lain'",
      R5: "penjamin_hubungan 'IRT' -> 'Ibu Rumah Tangga'",
    };
    let totalUbah = 0;
    for (const k of ['R1', 'R2', 'R3', 'R4', 'R5']) {
      const daftar = rencana[k];
      totalUbah += daftar.length;
      console.log(`${k} — ${label[k]}: ${daftar.length} baris`);
      for (const d of daftar.slice(0, 8)) {
        console.log(`    id ${d.id}: ${JSON.stringify(d.lama)} -> ${JSON.stringify(d.baru)}`);
      }
      if (daftar.length > 8) console.log(`    ... dan ${daftar.length - 8} lagi`);
    }
    console.log(`\nR6 — tanggal aneh (HANYA DILAPORKAN, tidak diubah): ${anomali.length} baris`);
    for (const a of anomali.slice(0, 40)) {
      console.log(`    id ${a.id} ${a.no_registrasi || ''} ${a.nama || ''} | lahir=${a.tgl_lahir || '-'} mulai=${a.tgl_mulai || '-'} akhir=${a.tgl_akhir || '-'}`);
    }
    console.log(`\nTotal baris yang akan berubah: ${totalUbah} (dari ${total})`);

    if (dryRun) {
      console.log('\nDRY-RUN selesai — tidak ada yang ditulis.');
      console.log('Kalau hasilnya sudah benar, jalankan:');
      console.log('  node tools/normalisasi-data-klien.js --apply\n');
      return;
    }

    // --- APPLY: backup dulu, lalu tulis dalam satu transaksi ---
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const backupPath = `${dbPath}.bak-${stamp}`;
    fs.copyFileSync(dbPath, backupPath);
    console.log(`\nBackup dibuat: ${backupPath}`);

    const updTempat = db.prepare('UPDATE klien SET tempat_lahir = ? WHERE id = ?');
    const updNama = db.prepare('UPDATE klien SET nama = ? WHERE id = ?');
    const updPend = db.prepare('UPDATE klien SET pendidikan_terakhir = ? WHERE id = ?');
    const updKerja = db.prepare('UPDATE klien SET pekerjaan = ? WHERE id = ?');
    const updHub = db.prepare('UPDATE klien SET penjamin_hubungan = ? WHERE id = ?');
    db.exec('BEGIN');
    try {
      for (const d of rencana.R1) updTempat.run(d.baru, d.id);
      for (const d of rencana.R2) updNama.run(d.baru, d.id);
      for (const d of rencana.R3) updPend.run(d.baru, d.id);
      for (const d of rencana.R4) updKerja.run(d.baru, d.id);
      for (const d of rencana.R5) updHub.run(d.baru, d.id);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      console.error(`\nERROR saat menulis, semua dibatalkan: ${e.message}`);
      console.error(`Database asli aman di backup: ${backupPath}\n`);
      process.exit(1);
    }
    const totalAkhir = db.prepare('SELECT COUNT(*) c FROM klien').get().c;
    console.log(`\nSELESAI. Baris diubah: ${totalUbah}. Total baris klien: ${total} -> ${totalAkhir} (harus sama).`);
    console.log(`Backup: ${backupPath}`);
    console.log('Jalankan lagi skrip ini kapan pun — bila sudah bersih, hasilnya 0 perubahan.');
    console.log(`Masih menunggu cek manual: ${anomali.length} tanggal aneh + 80 nama duplikat + 39 baris Data Perlu Perbaikan.\n`);
  } finally {
    db.close();
  }
}

main();
