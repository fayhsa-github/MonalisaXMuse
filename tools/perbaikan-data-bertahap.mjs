// Perbaikan data bertahap Monalisa v1.45 — deadline Litmas kosong
// diisi mengikuti tanggal penyelesaian (keputusan Fayhsa 13 Des 2026
// malam): PERTAMA tanggal surat keluar finalisasi Srikandi
// (finalisasi_laporan.tgl_kirim_srikandi), kalau tidak ada baru
// tanggal Sidang TPP terkait (sidang_klien -> sidang_tpp.tanggal).
// Urutan ini keputusan Fayhsa — jangan dibalik.
//
// Pakai:
//   node tools/perbaikan-data-bertahap.mjs --db <berkas.db>          (dry-run, tanpa tulis)
//   node tools/perbaikan-data-bertahap.mjs --db <berkas.db> --apply  (backup + satu transaksi)
//   tambah --json untuk keluaran mesin.
//
// Aturan:
// - Hanya Litmas yang deadline-nya kosong (NULL/kosong) yang diisi;
//   deadline yang sudah terisi tidak disentuh sama sekali.
// - Litmas 2027 ke atas tidak disentuh (jangkar tahun noreg
//   no_permintaan, definisi sama dengan aplikasi: LIT-YYYY atau
//   segmen akhir .../YYYY[-N]; noreg tanpa tahun terbaca memakai
//   tahun tgl_diterima lalu tgl_permintaan sebagai penjaga — bila
//   itu pun 2027+, tetap tidak disentuh).
// - Litmas terarsip tidak disentuh (bila kolom arsip ada).
// - Tautan finalisasi: finalisasi_laporan.litmas_id langsung, atau
//   lewat sidang yang sama (finalisasi_laporan.sidang_id =
//   sidang_klien.sidang_id untuk Litmas itu) — satu sidang satu
//   finalisasi, peserta sidangnya bisa banyak. Tautan sidang:
//   sidang_klien.litmas_id -> sidang_tpp.tanggal.
// - Bila ada beberapa tanggal sah dari sumber yang sama, dipakai
//   yang paling awal (penyelesaian pertama). Tanggal harus tanggal
//   kalender yang sah; format yang diterima YYYY-MM-DD (boleh
//   berjam) dan DD/MM/YYYY / DD-MM-YYYY, disimpan sebagai YYYY-MM-DD.
// - Yang tidak punya kedua sumber tetap kosong dan dilaporkan.
// Dry-run membuka berkas read-only (tidak mengubah satu byte pun).
// --apply: backup berkas dulu (<db>.bak-perbaikan-bertahap-<waktu>),
// lalu SATU transaksi; idempoten (apply kedua: 0 baris berubah).
// Apply ke DB live butuh persetujuan terpisah sesudah angka dry-run
// dilaporkan; jangan jalankan --apply saat server memakai DB itu.
import { copyFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const args = process.argv.slice(2);
const ambil = (nama) => { const i = args.indexOf(nama); return i >= 0 ? args[i + 1] : null; };
const dbPath = ambil('--db');
const apply = args.includes('--apply');
const json = args.includes('--json');
if (!dbPath || !existsSync(dbPath)) {
  console.error('Pakai: node tools/perbaikan-data-bertahap.mjs --db <berkas.db> [--apply] [--json]');
  process.exit(2);
}

// Tahun noreg Litmas — cermin tahunNoregLitmas/tahunLitmas server.js.
function tahunLitmas(l) {
  const no = String((l && l.no_permintaan) || '').trim();
  let cocok = no.match(/^LIT-((?:19|20)\d{2})(?:-|$)/);
  if (cocok) return Number(cocok[1]);
  cocok = no.match(/(?:^|[/-])((?:19|20)\d{2})(?:-\d{1,4})?$/);
  if (cocok) return Number(cocok[1]);
  for (const f of ['tgl_diterima', 'tgl_permintaan']) {
    const v = String((l && l[f]) || '').slice(0, 4);
    if (/^(19|20)\d{2}$/.test(v)) return Number(v);
  }
  return null;
}
// Tanggal kalender sah -> 'YYYY-MM-DD', selain itu null.
function tanggalSah(v) {
  const teks = String(v || '').trim();
  let m = teks.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/);
  let y, mo, d;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else {
    m = teks.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!m) return null;
    d = +m[1]; mo = +m[2]; y = +m[3];
  }
  if (y < 1900 || y > 2100) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
const idKan = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? String(Math.trunc(n)) : String(v);
};
function tabelAda(db, nama) {
  return !!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(nama);
}
function kolomAda(db, tabel, kolom) {
  return db.prepare(`PRAGMA table_info(${tabel})`).all().some((c) => c.name === kolom);
}

// Rencana pengisian: satu baris per Litmas deadline kosong yang
// boleh disentuh, dengan sumber tanggalnya.
function buatRencana(db) {
  if (!tabelAda(db, 'litmas')) throw new Error('Tabel litmas tidak ditemukan di berkas ini.');
  const adaArsip = kolomAda(db, 'litmas', 'arsip_pada');
  const litmas = db.prepare(`SELECT id, no_permintaan, tgl_permintaan, tgl_diterima, deadline
    ${adaArsip ? ', arsip_pada' : ''} FROM litmas`).all();

  // Tanggal finalisasi per Litmas (paling awal yang sah).
  const tglFinalisasi = new Map();
  const catat = (map, litmasId, tgl) => {
    const k = idKan(litmasId);
    const t = tanggalSah(tgl);
    if (!k || !t) return;
    if (!map.has(k) || t < map.get(k)) map.set(k, t);
  };
  // Peserta sidang: litmas_id -> daftar sidang_id, dan sebaliknya.
  const sidangPerLitmas = new Map();
  const litmasPerSidang = new Map();
  if (tabelAda(db, 'sidang_klien')) {
    for (const sk of db.prepare('SELECT sidang_id, litmas_id FROM sidang_klien').all()) {
      const lid = idKan(sk.litmas_id), sidId = idKan(sk.sidang_id);
      if (!lid || !sidId) continue;
      if (!sidangPerLitmas.has(lid)) sidangPerLitmas.set(lid, new Set());
      sidangPerLitmas.get(lid).add(sidId);
      if (!litmasPerSidang.has(sidId)) litmasPerSidang.set(sidId, new Set());
      litmasPerSidang.get(sidId).add(lid);
    }
  }
  if (tabelAda(db, 'finalisasi_laporan') && kolomAda(db, 'finalisasi_laporan', 'tgl_kirim_srikandi')) {
    const adaLitmasId = kolomAda(db, 'finalisasi_laporan', 'litmas_id');
    const adaSidangId = kolomAda(db, 'finalisasi_laporan', 'sidang_id');
    const kolom = ['tgl_kirim_srikandi',
      adaLitmasId ? 'litmas_id' : 'NULL AS litmas_id',
      adaSidangId ? 'sidang_id' : 'NULL AS sidang_id'].join(', ');
    for (const f of db.prepare(`SELECT ${kolom} FROM finalisasi_laporan`).all()) {
      if (f.litmas_id !== null && f.litmas_id !== undefined && f.litmas_id !== '') {
        catat(tglFinalisasi, f.litmas_id, f.tgl_kirim_srikandi);
      }
      // Lewat sidang yang sama: semua peserta Litmas sidang itu.
      for (const lid of litmasPerSidang.get(idKan(f.sidang_id)) || []) {
        catat(tglFinalisasi, lid, f.tgl_kirim_srikandi);
      }
    }
  }
  // Tanggal sidang TPP per Litmas (paling awal yang sah).
  const tglSidang = new Map();
  if (tabelAda(db, 'sidang_tpp') && kolomAda(db, 'sidang_tpp', 'tanggal')) {
    const tanggalSidang = new Map();
    for (const s of db.prepare('SELECT id, tanggal FROM sidang_tpp').all()) {
      const t = tanggalSah(s.tanggal);
      if (t) tanggalSidang.set(idKan(s.id), t);
    }
    for (const [lid, daftarSidang] of sidangPerLitmas) {
      for (const sidId of daftarSidang) {
        if (tanggalSidang.has(sidId)) catat(tglSidang, lid, tanggalSidang.get(sidId));
      }
    }
  }

  const hasil = {
    total_litmas: litmas.length,
    deadline_sudah_terisi: 0,
    deadline_kosong: 0,
    dilewati_2027: 0,
    dilewati_terarsip: 0,
    dari_finalisasi_srikandi: 0,
    dari_sidang_tpp: 0,
    tetap_kosong: 0,
    rencana: [],
  };
  for (const l of litmas) {
    if (l.deadline !== null && l.deadline !== undefined && String(l.deadline).trim() !== '') {
      hasil.deadline_sudah_terisi++;
      continue;
    }
    hasil.deadline_kosong++;
    if (adaArsip && l.arsip_pada) { hasil.dilewati_terarsip++; continue; }
    const tahun = tahunLitmas(l);
    if (tahun !== null && tahun >= 2027) { hasil.dilewati_2027++; continue; }
    const k = idKan(l.id);
    // Urutan Fayhsa: finalisasi Srikandi dulu, baru Sidang TPP.
    if (tglFinalisasi.has(k)) {
      hasil.dari_finalisasi_srikandi++;
      hasil.rencana.push({ litmas_id: l.id, no_permintaan: l.no_permintaan, deadline: tglFinalisasi.get(k), sumber: 'finalisasi_srikandi' });
    } else if (tglSidang.has(k)) {
      hasil.dari_sidang_tpp++;
      hasil.rencana.push({ litmas_id: l.id, no_permintaan: l.no_permintaan, deadline: tglSidang.get(k), sumber: 'sidang_tpp' });
    } else {
      hasil.tetap_kosong++;
    }
  }
  return hasil;
}

function cetak(hasil) {
  const { rencana, ...tampil } = hasil;
  if (json) { console.log(JSON.stringify(tampil, null, 1)); return; }
  console.log(`Perbaikan data bertahap v1.45 — deadline Litmas — ${hasil.mode.toUpperCase()} — ${hasil.db}`);
  if (hasil.backup) console.log(`Backup: ${hasil.backup}`);
  console.log(`Total Litmas: ${hasil.total_litmas}`);
  console.log(`Deadline sudah terisi (tidak disentuh): ${hasil.deadline_sudah_terisi}`);
  console.log(`Deadline kosong: ${hasil.deadline_kosong}`);
  console.log(`  dilewati Litmas 2027 ke atas: ${hasil.dilewati_2027}`);
  if (hasil.dilewati_terarsip) console.log(`  dilewati Litmas terarsip: ${hasil.dilewati_terarsip}`);
  console.log(`  diisi dari tanggal surat keluar finalisasi Srikandi: ${hasil.dari_finalisasi_srikandi}`);
  console.log(`  diisi dari tanggal Sidang TPP: ${hasil.dari_sidang_tpp}`);
  console.log(`  tetap kosong (tidak ada kedua sumber): ${hasil.tetap_kosong}`);
  if (hasil.diterapkan !== undefined) console.log(`Baris diterapkan: ${hasil.diterapkan}`);
}

if (!apply) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const hasil = { mode: 'dry-run', db: dbPath, ...buatRencana(db) };
    cetak(hasil);
  } finally { db.close(); }
} else {
  const stempel = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `${dbPath}.bak-perbaikan-bertahap-${stempel}`;
  copyFileSync(dbPath, backup);
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('BEGIN');
    const rencana = buatRencana(db);
    const ubah = db.prepare(`UPDATE litmas SET deadline=?
      WHERE id=? AND (deadline IS NULL OR TRIM(deadline)='')`);
    let diterapkan = 0;
    for (const r of rencana.rencana) {
      diterapkan += Number(ubah.run(r.deadline, r.litmas_id).changes);
    }
    db.exec('COMMIT');
    const hasil = { mode: 'apply', db: dbPath, backup, ...rencana, diterapkan };
    db.close();
    cetak(hasil);
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch (_) { /* abaikan */ }
    db.close();
    console.error('Apply gagal, transaksi dibatalkan. Backup tetap di', backup);
    console.error(e.message);
    process.exit(1);
  }
}
