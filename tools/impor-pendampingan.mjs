// Impor data Pendampingan anak — Monalisa v1.29.
// Rancangan: ~/workspace/rancangan-impor-pendampingan.md (§2/§3/§4/§5/§6).
//
// Pendampingan adalah layanan tersendiri (tabel `pendampingan`,
// menu sendiri), bukan Litmas dan bukan pembimbingan. Satu anak
// bisa punya banyak baris (Kepolisian -> Kejaksaan -> Pengadilan).
//
// Pencocokan klien memakai (nama dinormalisasi + tanggal lahir ISO)
// persis — TIDAK ada pencocokan fuzzy otomatis:
//   (a) cocok nama + tgl lahir  -> tertaut otomatis, klien lama
//       TIDAK diubah sama sekali (tgl_lahir Monalisa otoritatif).
//   (b) cocok nama saja         -> tinjauan manual. Dry-run menulis
//       file tinjauan; --apply TANPA file keputusan menahan baris
//       ini (tidak diimpor, dilaporkan) — tidak pernah digabung
//       paksa. Keputusan per ANAK: gabung / buat_baru / lewati.
//   (c) tidak ada di Monalisa   -> klien baru (satu baris klien per
//       anak): kategori Anak, jenis_penyerahan PENDAMPINGAN,
//       no_registrasi pola REG- (data lama/impor, bukan nomor
//       resmi v1.36), no_register_lama NULL, status tersimpan
//       'Registrasi' (Belum aktif, konsisten rekonsiliasi).
//
// Status pendampingan (heuristik bawaan): Selesai bila HASIL
// terisi, Berjalan bila kosong. Kolom NO. SK disimpan apa adanya
// (isinya di file sumber bukan nomor SK) dan TIDAK dipakai sebagai
// dasar hukum di mana pun. Nama file berita acara dicatat namanya
// saja — file fisiknya tidak ikut di CSV.
//
// PK dicocokkan nama persis (LOWER+TRIM) ke users.nama; yang tidak
// cocok pk_id-nya NULL dan dilaporkan (varian ejaan TIDAK digabung
// otomatis — keputusan manual).
//
// Pemakaian (dari root repo):
//   node tools/impor-pendampingan.mjs --csv <path-csv> [--db <path-db>]
//       [--tinjauan <path-file-tinjauan>] [--json]          (dry-run)
//   node tools/impor-pendampingan.mjs --csv <path-csv> --apply
//       [--db <path-db>] [--keputusan <path-file-keputusan>]
// Default: dry-run (tidak menulis DB; hanya file tinjauan),
// --db data/monalisa.db, --tinjauan data/impor-pendampingan-tinjauan.csv
// (folder data/ tidak masuk git — file tinjauan berisi nama anak,
// jangan disebar/commit). --csv wajib disebut eksplisit supaya
// tidak ada file data yang terimpor karena tebakan path.
// --apply membuat backup dulu (<db>.bak-impor-pendampingan-<stempel>),
// lalu SATU transaksi; idempoten lewat no_register UNIQUE
// (jalankan ulang = 0 baris baru). Baris lama tidak diubah.
// JANGAN jalankan --apply saat server memakai DB itu, dan jalankan
// server sekali dulu sesudah pull supaya migrasi v1.29 (jenis
// penyerahan LITMAS/PENDAMPINGAN) sudah diterapkan — skrip menolak
// --apply bila CHECK lama masih ada, dengan pesan yang jelas.
// Impor ke DB live butuh persetujuan terpisah Fayhsa.
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Papa = require('papaparse');

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const JENIS_CSV_KE_KODE = {
  'Pendampingan di Kepolisian': 'Pendampingan.Pol',
  'Pendampingan di Kejaksaan': 'Pendampingan.Kjk',
  'Pendampingan di Pengadilan': 'Pendampingan.PN',
  'Pendampingan Diversi di Kepolisian': 'Div.Pol',
  'Pendampingan Diversi di Kejaksaan': 'Div.Kjk',
  'Pendampingan Diversi di Pengadilan': 'Div.PN',
};
const HEADER_WAJIB = ['No Urut', 'Surat Masuk', 'Tanggal Surat Masuk', 'Tanggal Registrasi',
  'Jenis Pendampingan', 'NO. REG. PENDAMPINGAN', 'NAMA', 'NAMA PK', 'JENIS KELAMIN',
  'TEMPAT LAHIR', 'TANGGAL LAHIR', 'AGAMA', 'ALAMAT', 'PASAL', 'UU/ KUHP',
  'PERKARA UTAMA DAN JUNCTO', 'TINDAK PIDANA', 'ASAL PERMINTAAN', 'TANGGAL PENDAMPINGAN',
  'NAMA PENYIDIK', 'NAMA JAKSA', 'NAMA HAKIM', 'HASIL PENDAMPINGAN',
  'FILE BERITA ACARA / KESEPAKATAN', 'NO. SK/PENETAPAN/PUTUSAN', 'FILE PENETAPAN',
  'Kategori Usia', 'TAHUN'];
const BULAN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7,
  agustus: 8, september: 9, oktober: 10, nopember: 11, november: 11, desember: 12 };

function parseArgs(argv) {
  const o = { csv: null, db: resolve(ROOT, 'data/monalisa.db'), apply: false, json: false,
    tinjauan: resolve(ROOT, 'data/impor-pendampingan-tinjauan.csv'), keputusan: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--csv' && argv[i + 1]) o.csv = resolve(argv[++i]);
    else if (a === '--db' && argv[i + 1]) o.db = resolve(argv[++i]);
    else if (a === '--tinjauan' && argv[i + 1]) o.tinjauan = resolve(argv[++i]);
    else if (a === '--keputusan' && argv[i + 1]) o.keputusan = resolve(argv[++i]);
    else if (a === '--apply') o.apply = true;
    else if (a === '--dry-run') o.apply = false;
    else if (a === '--json') o.json = true;
    else { console.error(`Argumen tidak dikenal: ${a}`); usage(); process.exit(2); }
  }
  if (!o.csv) { console.error('--csv wajib diisi (path file CSV pendampingan).'); usage(); process.exit(2); }
  return o;
}
function usage() {
  console.error('Pakai: node tools/impor-pendampingan.mjs --csv <path> [--db <path>] [--tinjauan <path>] [--json]');
  console.error('       node tools/impor-pendampingan.mjs --csv <path> --apply [--db <path>] [--keputusan <path>]');
}

const bersih = (v) => {
  const t = String(v ?? '').trim();
  return t === '' ? null : t;
};
const normNama = (v) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

// Tanggal CSV campuran: DD/MM/YYYY dan "D Month YYYY" (Indonesia,
// termasuk ejaan lama Nopember). Nilai rusak -> { iso: null, rusak }.
function parseTanggal(v) {
  const t = bersih(v);
  if (!t) return { iso: null, rusak: false };
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return isoDari(+m[3], +m[2], +m[1], t);
  m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (m && BULAN[m[2].toLowerCase()]) return isoDari(+m[3], BULAN[m[2].toLowerCase()], +m[1], t);
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return isoDari(+m[1], +m[2], +m[3], t);
  return { iso: null, rusak: true, nilai: t };
}
function isoDari(y, mo, d, asli) {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return { iso: null, rusak: true, nilai: asli };
  }
  return { iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, rusak: false };
}

function bacaCsv(csvPath) {
  const teks = readFileSync(csvPath, 'utf8');
  const hasil = Papa.parse(teks, { skipEmptyLines: false });
  const baris = hasil.data;
  // Baris pertama file sumber adalah baris angka sampah (1,2,3,...);
  // header dicari dari isinya, bukan diasumsikan di baris pertama.
  // Nomor baris laporan (baris_file) menghitung header sebagai
  // baris 1 — sama dengan Lampiran A rancangan (Almaliq = baris 2,
  // tanggal rusak Muhamad Wifaqi Dauri = baris 163).
  const idxHeader = baris.findIndex(r => Array.isArray(r)
    && r.map(c => String(c ?? '').trim()).includes('NO. REG. PENDAMPINGAN')
    && r.map(c => String(c ?? '').trim()).includes('NAMA'));
  if (idxHeader < 0) throw new Error('Header CSV pendampingan tidak ditemukan (kolom NO. REG. PENDAMPINGAN / NAMA).');
  const header = baris[idxHeader].map(c => String(c ?? '').trim());
  const kurang = HEADER_WAJIB.filter(h => !header.includes(h));
  if (kurang.length) throw new Error(`Kolom CSV kurang: ${kurang.join(', ')}`);
  const rows = [];
  let kosong = 0;
  for (let i = idxHeader + 1; i < baris.length; i++) {
    const sel = baris[i];
    if (!Array.isArray(sel) || sel.every(c => String(c ?? '').trim() === '')) continue;
    const d = {};
    header.forEach((h, j) => { d[h] = sel[j] ?? ''; });
    d._baris = i - idxHeader + 1;
    if (!bersih(d['NAMA']) && !bersih(d['NO. REG. PENDAMPINGAN'])) { kosong++; continue; }
    rows.push(d);
  }
  return { rows, kosong, sampah: idxHeader };
}

function siapkanBaris(rows) {
  const tanggalRusak = [];
  for (const d of rows) {
    d._nama = bersih(d['NAMA']);
    d._norm = normNama(d['NAMA']);
    d._noRegister = bersih(d['NO. REG. PENDAMPINGAN']);
    d._jenisKode = JENIS_CSV_KE_KODE[bersih(d['Jenis Pendampingan'])] || null;
    for (const [kolom, kunci] of [['TANGGAL LAHIR', '_tglLahir'], ['Tanggal Surat Masuk', '_tglSurat'],
      ['Tanggal Registrasi', '_tglRegistrasi'], ['TANGGAL PENDAMPINGAN', '_tglPendampingan']]) {
      const p = parseTanggal(d[kolom]);
      d[kunci] = p.iso;
      if (p.rusak) tanggalRusak.push({ baris: d._baris, nama: d._nama, kolom, nilai: p.nilai });
    }
    d._hasil = bersih(d['HASIL PENDAMPINGAN']);
    d._status = d._hasil ? 'Selesai' : 'Berjalan';
    d._pkNama = bersih(d['NAMA PK']);
    d._kunciAnak = `${d._norm}|${d._tglLahir || ''}`;
  }
  return tanggalRusak;
}

function kolomTabel(db, tabel) {
  try { return db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name); }
  catch (e) { return []; }
}
function adaTabel(db, tabel) {
  return !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(tabel);
}

function klasifikasi(db, rows) {
  const adaArsipKlien = kolomTabel(db, 'klien').includes('arsip_pada');
  const klien = db.prepare(`SELECT id, nama, tgl_lahir, no_register_lama, no_registrasi, status, kategori
    FROM klien${adaArsipKlien ? ' WHERE arsip_pada IS NULL' : ''}`).all();
  const byKey = new Map(); const byNama = new Map();
  for (const k of klien) {
    const norm = normNama(k.nama);
    const tgl = k.tgl_lahir ? String(k.tgl_lahir).slice(0, 10) : '';
    const kunci = `${norm}|${tgl}`;
    if (!byKey.has(kunci)) byKey.set(kunci, []);
    byKey.get(kunci).push(k);
    if (!byNama.has(norm)) byNama.set(norm, []);
    byNama.get(norm).push(k);
  }
  const users = db.prepare('SELECT id, nama FROM users').all();
  const pkByNorm = new Map(users.map(u => [normNama(u.nama), u]));
  const sudahAda = new Set();
  if (adaTabel(db, 'pendampingan')) {
    for (const r of db.prepare('SELECT no_register FROM pendampingan WHERE no_register IS NOT NULL').all()) {
      sudahAda.add(String(r.no_register).trim());
    }
  }
  for (const d of rows) {
    d._sudahAda = !!(d._noRegister && sudahAda.has(d._noRegister));
    const pk = d._pkNama ? pkByNorm.get(normNama(d._pkNama)) : null;
    d._pkId = pk ? pk.id : null;
    const persis = d._tglLahir ? (byKey.get(d._kunciAnak) || []) : [];
    const senama = byNama.get(d._norm) || [];
    if (!d._noRegister || !d._jenisKode) {
      d._kelompok = 'bermasalah';
      d._alasanBermasalah = !d._noRegister ? 'no register kosong' : `jenis tidak dikenal: ${bersih(d['Jenis Pendampingan'])}`;
      d._kandidat = senama;
    } else if (persis.length === 1) {
      d._kelompok = 'a'; d._klienId = persis[0].id; d._kandidat = persis;
    } else if (senama.length) {
      // Nama cocok tapi tgl lahir beda/kosong, atau kandidat persis
      // lebih dari satu: jangan digabung mesin.
      d._kelompok = 'b'; d._kandidat = persis.length > 1 ? persis : senama;
    } else {
      d._kelompok = 'c'; d._kandidat = [];
    }
  }
}

function ringkas(rows, kosong, tanggalRusak) {
  const per = (g) => rows.filter(d => d._kelompok === g);
  const anak = (daftar) => new Set(daftar.map(d => d._kunciAnak)).size;
  const pkNull = rows.filter(d => d._pkId === null);
  const pkNullNama = {};
  for (const d of pkNull) pkNullNama[d._pkNama || '(kosong)'] = (pkNullNama[d._pkNama || '(kosong)'] || 0) + 1;
  const noReg = rows.map(d => d._noRegister).filter(Boolean);
  const duplikat = noReg.filter((v, i) => noReg.indexOf(v) !== i);
  // 10 nama bertanggal-lahir-ganda di CSV sendiri (§1.4/§3.4).
  const tglPerNama = new Map();
  for (const d of rows) {
    if (!d._tglLahir) continue;
    if (!tglPerNama.has(d._norm)) tglPerNama.set(d._norm, new Map());
    const m = tglPerNama.get(d._norm);
    m.set(d._tglLahir, (m.get(d._tglLahir) || 0) + 1);
  }
  const ganda = [...tglPerNama.entries()].filter(([, m]) => m.size > 1)
    .map(([norm, m]) => ({
      nama: rows.find(d => d._norm === norm)._nama,
      tanggal: [...m.entries()].sort().map(([tgl, jumlah]) => ({ tgl_lahir: tgl, baris: jumlah })),
    })).sort((x, y) => x.nama.localeCompare(y.nama));
  return {
    siap: rows.length,
    otomatis: { baris: per('a').length, anak: anak(per('a')) },
    manual: { baris: per('b').length, anak: anak(per('b')) },
    klien_baru: { baris: per('c').length, anak: anak(per('c')) },
    bermasalah: per('bermasalah').map(d => ({ baris: d._baris, nama: d._nama, alasan: d._alasanBermasalah })),
    pk_null: { baris: pkNull.length, nama: pkNullNama },
    kosong_dilewati: kosong,
    tanggal_rusak: tanggalRusak,
    nama_tgl_lahir_ganda: ganda,
    duplikat_no_register: [...new Set(duplikat)],
    sudah_ada_di_db: rows.filter(d => d._sudahAda).length,
    status: {
      Selesai: rows.filter(d => d._status === 'Selesai').length,
      Berjalan: rows.filter(d => d._status === 'Berjalan').length,
    },
    file_berita_acara_terisi: rows.filter(d => bersih(d['FILE BERITA ACARA / KESEPAKATAN'])).length,
  };
}

function csvSel(v) {
  const t = String(v ?? '');
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}
function tulisTinjauan(pathTinjauan, rows) {
  const kepala = ['baris_file', 'no_register', 'nama', 'tgl_lahir_csv', 'jenis_pendampingan', 'tahun',
    'kandidat_id', 'kandidat_nama', 'kandidat_tgl_lahir', 'kandidat_no_register_lama',
    'keputusan', 'klien_id_tujuan'];
  const garis = [kepala.join(',')];
  for (const d of rows.filter(x => x._kelompok === 'b')) {
    const k = d._kandidat[0] || {};
    garis.push([d._baris, d._noRegister, d._nama, d._tglLahir || '', bersih(d['Jenis Pendampingan']),
      bersih(d['TAHUN']) || '', k.id ?? '', k.nama || '', k.tgl_lahir || '',
      k.no_register_lama || '', '', ''].map(csvSel).join(','));
  }
  mkdirSync(dirname(pathTinjauan), { recursive: true });
  writeFileSync(pathTinjauan, garis.join('\n') + '\n', 'utf8');
  return garis.length - 1;
}

function bacaKeputusan(pathKeputusan, rows) {
  // Keputusan per anak (nama + tgl lahir CSV). Baris keputusan
  // untuk anak yang sama harus konsisten; nilai tak dikenal atau
  // bertentangan = berhenti sebelum menulis apa pun.
  const hasil = Papa.parse(readFileSync(pathKeputusan, 'utf8'), { header: true, skipEmptyLines: true });
  const perAnak = new Map();
  for (const r of hasil.data) {
    const keputusan = bersih(r.keputusan);
    if (!keputusan) continue;
    if (!['gabung', 'buat_baru', 'lewati'].includes(keputusan)) {
      throw new Error(`Keputusan tidak dikenal: "${keputusan}" (pilih gabung / buat_baru / lewati)`);
    }
    const kunci = `${normNama(r.nama)}|${bersih(r.tgl_lahir_csv) || ''}`;
    const tujuan = bersih(r.klien_id_tujuan) ? Number(r.klien_id_tujuan) : null;
    const lama = perAnak.get(kunci);
    if (lama && (lama.keputusan !== keputusan || (lama.tujuan && tujuan && lama.tujuan !== tujuan))) {
      throw new Error(`Keputusan bertentangan untuk anak yang sama: ${r.nama}`);
    }
    perAnak.set(kunci, { keputusan, tujuan: tujuan || (lama && lama.tujuan) || null });
  }
  // Pastikan keputusan menunjuk anak kelompok (b) yang dikenal.
  const kunciB = new Set(rows.filter(d => d._kelompok === 'b').map(d => d._kunciAnak));
  for (const kunci of perAnak.keys()) {
    if (!kunciB.has(kunci)) throw new Error(`Keputusan untuk anak yang bukan kelompok tinjauan: ${kunci}`);
  }
  return perAnak;
}

function buatKlienBaru(db, daftarBaris, sumberFile, urutBukuBerikut) {
  // Satu baris klien per anak. Identitas dari baris-barisnya:
  // nilai tak-kosong terakhir (paling mutakhir di file) untuk
  // alamat/agama/dst.; PK dari baris terakhir yang PK-nya cocok.
  const ambil = (kolom) => {
    let v = null;
    for (const d of daftarBaris) { const x = bersih(d[kolom]); if (x) v = x; }
    return v;
  };
  const pertama = daftarBaris[0];
  const jkTeks = (ambil('JENIS KELAMIN') || '').toLowerCase();
  const pkId = [...daftarBaris].reverse().find(d => d._pkId !== null)?._pkId ?? null;
  const tglDaftar = daftarBaris.map(d => d._tglRegistrasi).filter(Boolean).sort()[0] || null;
  const tahun = new Date().getFullYear();
  let noRegistrasi = null;
  for (let seq = 1; seq < 100000 && !noRegistrasi; seq++) {
    const calon = `REG-${tahun}-${String(Date.now()).slice(-6)}${String(seq).padStart(4, '0')}`;
    if (!db.prepare('SELECT 1 FROM klien WHERE no_registrasi=?').get(calon)) noRegistrasi = calon;
  }
  const colsKlien = new Set(kolomTabel(db, 'klien'));
  const nilai = {
    no_registrasi: noRegistrasi,
    nama: pertama._nama,
    tgl_lahir: pertama._tglLahir,
    jenis_kelamin: jkTeks.startsWith('perempuan') ? 'P' : jkTeks.startsWith('laki') ? 'L' : null,
    kategori: 'Anak',
    alamat: ambil('ALAMAT'),
    pasal: ambil('PASAL'),
    jenis_program: 'PENDAMPINGAN',
    asal: ambil('ASAL PERMINTAAN'),
    pk_id: pkId === null ? null : String(pkId),
    status: 'Registrasi',
    is_contoh: 0,
    tempat_lahir: ambil('TEMPAT LAHIR'),
    agama: ambil('AGAMA'),
    tgl_daftar: tglDaftar,
    kode_buku: 'ANAK',
    no_urut_buku: urutBukuBerikut(),
    jenis_penyerahan: 'PENDAMPINGAN',
    wajib_sidik_jari: 0,
    no_register_lama: null,
    legacy_json: JSON.stringify({ sumber: 'impor-pendampingan', file: sumberFile,
      baris_file: daftarBaris.map(d => d._baris) }),
  };
  const kolom = Object.keys(nilai).filter(c => colsKlien.has(c));
  const info = db.prepare(`INSERT INTO klien (${kolom.join(',')}) VALUES (${kolom.map(() => '?').join(',')})`)
    .run(...kolom.map(c => nilai[c]));
  return info.lastInsertRowid;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!existsSync(o.csv)) { console.error(`CSV tidak ditemukan: ${o.csv}`); process.exit(2); }
  if (!existsSync(o.db)) { console.error(`DB tidak ditemukan: ${o.db}`); process.exit(2); }
  const { rows, kosong } = bacaCsv(o.csv);
  const tanggalRusak = siapkanBaris(rows);
  const db = new DatabaseSync(o.db, { readOnly: !o.apply });
  try {
    if (!adaTabel(db, 'klien') || !adaTabel(db, 'users')) {
      console.error('Tabel klien/users tidak ditemukan — bukan database Monalisa.'); process.exit(2);
    }
    klasifikasi(db, rows);
    const ringkasan = ringkas(rows, kosong, tanggalRusak);
    const laporan = {
      mode: o.apply ? 'APPLY' : 'DRY-RUN',
      csv: o.csv, db: o.db,
      tanggal_acuan: db.prepare("SELECT date('now','localtime') d").get().d,
      ...ringkasan,
    };

    if (!o.apply) {
      laporan.file_tinjauan = o.tinjauan;
      laporan.baris_tinjauan = tulisTinjauan(o.tinjauan, rows);
      cetakLaporan(laporan, o);
      return;
    }

    // --- APPLY ---
    // Migrasi v1.29 harus sudah jalan (server start sekali sesudah
    // pull): tanpa itu CHECK lama menolak jenis_penyerahan
    // PENDAMPINGAN untuk klien baru.
    const klienSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='klien'").get() || {}).sql || '';
    if (klienSql.includes("'LITMAS_PENDAMPINGAN'")) {
      console.error('DB masih memakai jenis penyerahan lama. Jalankan server sekali (migrasi v1.29), hentikan, lalu ulangi --apply.');
      process.exit(2);
    }
    if (!kolomTabel(db, 'klien').includes('jenis_penyerahan')) {
      console.error('Kolom klien.jenis_penyerahan belum ada. Jalankan server sekali (migrasi), hentikan, lalu ulangi --apply.');
      process.exit(2);
    }
    const keputusan = o.keputusan ? bacaKeputusan(o.keputusan, rows) : new Map();
    // Rencana per baris sebelum menulis: tentukan klien tujuan /
    // buat baru / tahan, supaya kesalahan keputusan berhenti di awal.
    const rencanaBaru = new Map(); // kunciAnak -> daftar baris (klien baru)
    let ditahan = 0; const ditahanPerAnak = new Set();
    for (const d of rows) {
      d._aksi = null;
      if (d._sudahAda) { d._aksi = 'sudah_ada'; continue; }
      if (d._kelompok === 'a') { d._aksi = 'taut'; d._tujuanId = d._klienId; }
      else if (d._kelompok === 'c') {
        d._aksi = 'baru';
        if (!rencanaBaru.has(d._kunciAnak)) rencanaBaru.set(d._kunciAnak, []);
        rencanaBaru.get(d._kunciAnak).push(d);
      } else if (d._kelompok === 'b') {
        const kep = keputusan.get(d._kunciAnak);
        if (!kep || kep.keputusan === 'lewati') { d._aksi = 'tahan'; ditahan++; ditahanPerAnak.add(d._kunciAnak); }
        else if (kep.keputusan === 'buat_baru') {
          d._aksi = 'baru';
          if (!rencanaBaru.has(d._kunciAnak)) rencanaBaru.set(d._kunciAnak, []);
          rencanaBaru.get(d._kunciAnak).push(d);
        } else { // gabung
          const tujuan = kep.tujuan || (d._kandidat.length === 1 ? d._kandidat[0].id : null);
          if (!tujuan) throw new Error(`Keputusan gabung untuk ${d._nama} butuh klien_id_tujuan (kandidat lebih dari satu).`);
          if (!db.prepare('SELECT 1 FROM klien WHERE id=?').get(tujuan)) {
            throw new Error(`klien_id_tujuan ${tujuan} untuk ${d._nama} tidak ditemukan.`);
          }
          d._aksi = 'taut'; d._tujuanId = tujuan;
        }
      } else { d._aksi = 'tahan'; ditahan++; ditahanPerAnak.add(d._kunciAnak); }
    }

    const stempel = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const backup = `${o.db}.bak-impor-pendampingan-${stempel}`;
    copyFileSync(o.db, backup);
    laporan.backup = backup;

    let klienBaru = 0; let pendampinganBaru = 0;
    db.exec('BEGIN');
    try {
      // Tabel dibuat schema.sql saat server start; dibuat juga di
      // sini (IF NOT EXISTS) supaya skrip aman di DB yang belum
      // pernah dilewati server versi ini.
      db.exec(`CREATE TABLE IF NOT EXISTS pendampingan (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
        no_register TEXT UNIQUE, jenis TEXT NOT NULL,
        no_surat_masuk TEXT, tgl_surat_masuk TEXT, tgl_registrasi TEXT,
        tgl_pendampingan TEXT, asal_permintaan TEXT, pasal TEXT,
        uu_kuhp TEXT, perkara_utama TEXT, tindak_pidana TEXT,
        nama_penyidik TEXT, nama_jaksa TEXT, nama_hakim TEXT,
        hasil TEXT, file_berita_acara TEXT, no_sk TEXT, file_penetapan TEXT,
        pk_id INTEGER REFERENCES users(id),
        status TEXT NOT NULL DEFAULT 'Berjalan' CHECK (status IN ('Berjalan','Selesai')),
        legacy_json TEXT, created_by INTEGER REFERENCES users(id),
        created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
        arsip_pada TEXT, arsip_oleh TEXT, arsip_alasan TEXT)`);
      db.exec('CREATE INDEX IF NOT EXISTS idx_pendampingan_klien ON pendampingan(klien_id)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_pendampingan_pk ON pendampingan(pk_id)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_pendampingan_jenis ON pendampingan(jenis)');

      let urutBuku = null;
      const urutBukuBerikut = () => {
        if (urutBuku === null) {
          urutBuku = db.prepare("SELECT COALESCE(MAX(CAST(no_urut_buku AS INTEGER)),0) m FROM klien WHERE kode_buku='ANAK'").get().m;
        }
        return ++urutBuku;
      };
      const idBaruPerAnak = new Map();
      for (const [kunci, daftar] of rencanaBaru) {
        idBaruPerAnak.set(kunci, buatKlienBaru(db, daftar, basename(o.csv), urutBukuBerikut));
        klienBaru++;
      }
      const ins = db.prepare(`INSERT INTO pendampingan
        (klien_id,no_register,jenis,no_surat_masuk,tgl_surat_masuk,tgl_registrasi,tgl_pendampingan,
         asal_permintaan,pasal,uu_kuhp,perkara_utama,tindak_pidana,nama_penyidik,nama_jaksa,
         nama_hakim,hasil,file_berita_acara,no_sk,file_penetapan,pk_id,status,legacy_json)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
      for (const d of rows) {
        if (d._aksi !== 'taut' && d._aksi !== 'baru') continue;
        const klienId = d._aksi === 'baru' ? idBaruPerAnak.get(d._kunciAnak) : d._tujuanId;
        const legacy = { sumber: 'impor-pendampingan', file: basename(o.csv), baris_file: d._baris };
        for (const h of HEADER_WAJIB) legacy[h] = d[h] ?? '';
        ins.run(String(klienId), d._noRegister, d._jenisKode,
          bersih(d['Surat Masuk']), d._tglSurat, d._tglRegistrasi, d._tglPendampingan,
          bersih(d['ASAL PERMINTAAN']), bersih(d['PASAL']), bersih(d['UU/ KUHP']),
          bersih(d['PERKARA UTAMA DAN JUNCTO']), bersih(d['TINDAK PIDANA']),
          bersih(d['NAMA PENYIDIK']), bersih(d['NAMA JAKSA']), bersih(d['NAMA HAKIM']),
          d._hasil, bersih(d['FILE BERITA ACARA / KESEPAKATAN']),
          bersih(d['NO. SK/PENETAPAN/PUTUSAN']), bersih(d['FILE PENETAPAN']),
          d._pkId === null ? null : String(d._pkId), d._status, JSON.stringify(legacy));
        pendampinganBaru++;
      }
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (e2) { /* abaikan */ }
      throw e;
    }
    laporan.diterapkan = {
      pendampingan_baru: pendampinganBaru,
      klien_baru: klienBaru,
      ditahan: { baris: ditahan, anak: ditahanPerAnak.size },
      sudah_ada: rows.filter(d => d._aksi === 'sudah_ada').length,
      keputusan_dipakai: o.keputusan || null,
    };
    cetakLaporan(laporan, o);
  } finally {
    db.close();
  }
}

function cetakLaporan(l, o) {
  if (o.json) { console.log(JSON.stringify(l, null, 2)); return; }
  console.log(`== Impor Pendampingan v1.29 (${l.mode}) ==`);
  console.log(`CSV: ${l.csv}`);
  console.log(`DB: ${l.db} — tanggal acuan ${l.tanggal_acuan}`);
  console.log(`Baris siap impor: ${l.siap}`);
  console.log(`  (a) tertaut otomatis (nama + tgl lahir): ${l.otomatis.baris} baris / ${l.otomatis.anak} anak`);
  console.log(`  (b) tinjauan manual (nama saja): ${l.manual.baris} baris / ${l.manual.anak} anak`);
  console.log(`  (c) klien baru: ${l.klien_baru.baris} baris / ${l.klien_baru.anak} anak`);
  if (l.bermasalah.length) console.log(`  bermasalah (ditahan): ${l.bermasalah.map(x => `baris ${x.baris} ${x.nama} (${x.alasan})`).join('; ')}`);
  console.log(`PK tidak tertaut (pk_id NULL): ${l.pk_null.baris} baris / ${Object.keys(l.pk_null.nama).length} nama`);
  for (const [nama, jumlah] of Object.entries(l.pk_null.nama).sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${nama}: ${jumlah} baris`);
  }
  console.log(`Baris kosong dilewati: ${l.kosong_dilewati}`);
  console.log(`Tanggal rusak (diimpor NULL): ${l.tanggal_rusak.length}`);
  for (const t of l.tanggal_rusak) console.log(`  - baris ${t.baris} ${t.nama} — ${t.kolom}: ${t.nilai}`);
  console.log(`Nama bertanggal-lahir-ganda di CSV: ${l.nama_tgl_lahir_ganda.length}`);
  for (const g of l.nama_tgl_lahir_ganda) {
    console.log(`  - ${g.nama}: ${g.tanggal.map(t => `${t.tgl_lahir} (${t.baris} baris)`).join(', ')}`);
  }
  console.log(`Duplikat no_register di CSV: ${l.duplikat_no_register.length}`);
  console.log(`Status pendampingan: Selesai ${l.status.Selesai}, Berjalan ${l.status.Berjalan} (Selesai = HASIL terisi)`);
  console.log(`Nama file berita acara tercatat: ${l.file_berita_acara_terisi} (file fisik tidak ikut di CSV)`);
  console.log(`Sudah ada di DB (no_register sama, dilewati): ${l.sudah_ada_di_db}`);
  if (l.file_tinjauan) console.log(`File tinjauan kelompok (b): ${l.file_tinjauan} (${l.baris_tinjauan} baris) — isi kolom keputusan per anak (gabung/buat_baru/lewati), jangan disebar.`);
  if (l.diterapkan) {
    console.log(`DITERAPKAN: ${l.diterapkan.pendampingan_baru} baris pendampingan baru, ${l.diterapkan.klien_baru} klien baru, ditahan ${l.diterapkan.ditahan.baris} baris / ${l.diterapkan.ditahan.anak} anak, sudah ada ${l.diterapkan.sudah_ada}. Backup: ${l.backup}`);
  } else {
    console.log('DRY-RUN: DB tidak ditulis. Tambah --apply untuk menerapkan (backup dibuat dulu).');
  }
}

main();
