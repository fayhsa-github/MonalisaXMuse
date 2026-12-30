// v1.44 — Referensi tindak pidana dua lapis (Aktif 2026+ vs Historis).
// Keputusan Fayhsa 13 Des 2026: (a) dua lapis Aktif/Historis + NONAKTIF
// salah catat, (b) UU khusus Tier 1 pasal-level, (c) penyesuaian data
// klien langsung lewat skrip dry-run + backup (tools/
// penyesuaian-tindak-pidana.mjs). Prinsip audit: pasal historis klien
// TIDAK ditulis ulang ke nomor baru; padanan dicatat terpisah
// (padanan_id), baris terhubung klien tidak dihapus fisik.
const fs = require('fs');
const path = require('path');

function muatSeedRef(akar) {
  const berkas = path.join(akar, 'tools', 'seed-ref-tindak-pidana.json');
  if (!fs.existsSync(berkas)) return null;
  const data = JSON.parse(fs.readFileSync(berkas, 'utf8'));
  return Array.isArray(data) ? data : (data.baris || []);
}
// Kunci alami: dasar_hukum + undang_undang + pasal + ayat. Baris generik
// tanpa pasal dibedakan perkara (satu UU bisa punya >1 generik salah
// catat, mis. Pajak vs Perbankan sama-sama UU No. 10 Tahun 1998).
function kunciAlami(r) {
  // v4.70 — huruf ikut kunci alami: Pasal 477 ayat (1)
  // huruf e dan huruf f baris referensi berbeda.
  return [r.dasar_hukum || '', r.undang_undang || '', r.pasal || '', r.ayat || '',
    r.huruf || '', r.pasal ? '' : (r.perkara || '')].join('|').toLowerCase();
}
function pastikanKolomRef(db) {
  const ada = db.prepare('PRAGMA table_info(ref_tindak_pidana)').all().map(c => c.name);
  if (!ada.length) {
    db.exec(`CREATE TABLE IF NOT EXISTS ref_tindak_pidana (
      id INTEGER PRIMARY KEY AUTOINCREMENT, perkara TEXT, pasal TEXT,
      undang_undang TEXT, aturan_uu TEXT, pasal_uu_perkara TEXT,
      kategori INTEGER, kategori_nama TEXT, tindak_pidana TEXT,
      perlu_dilengkapi INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  }
  const kolom = [
    ['nama_baku', 'TEXT'], ['dasar_hukum', 'TEXT'], ['ayat', 'TEXT'],
    ['status', 'TEXT'], ['berlaku_mulai', 'TEXT'], ['berlaku_selesai', 'TEXT'],
    ['padanan_id', 'INTEGER'], ['huruf', 'TEXT'], ['deskripsi', 'TEXT'],
  ];
  const kini = db.prepare('PRAGMA table_info(ref_tindak_pidana)').all().map(c => c.name);
  for (const [nama, tipe] of kolom) {
    if (!kini.includes(nama)) db.exec(`ALTER TABLE ref_tindak_pidana ADD COLUMN ${nama} ${tipe}`);
  }
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_ref_tp_status ON ref_tindak_pidana(status, pasal)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_ref_tp_kunci ON ref_tindak_pidana(dasar_hukum, undang_undang, pasal, ayat)');
  } catch (e) { /* indeks bukan syarat jalan */ }
}
function pasalUuPerkara(r) {
  if (!r.pasal) return [r.undang_undang, r.perkara].filter(Boolean).join(' / ') || null;
  return `Pasal ${r.pasal}${r.ayat ? ` ayat (${r.ayat})` : ''}${r.huruf ? ` huruf ${r.huruf}` : ''}${r.undang_undang ? ' ' + r.undang_undang : ''}`;
}
// Terapkan seed berversi secara idempoten. Mengembalikan hitungan
// tambah/ubah/nonaktif/tetap + padanan. Aman dijalankan tiap start.
function terapkanSeedRef(db, seed) {
  pastikanKolomRef(db);
  const hasil = { tambah: 0, ubah: 0, nonaktif: 0, tetap: 0, duplikat_nonaktif: 0, padanan: 0, padanan_hilang: 0 };
  if (!seed || !seed.length) return hasil;
  // Klasifikasi baris lama yang belum punya dasar/status (termasuk baris
  // di luar seed, mis. Buku III KUHP lama -> HISTORIS, tidak tampil aktif).
  db.exec(`UPDATE ref_tindak_pidana SET dasar_hukum = CASE
      WHEN undang_undang='KUHP' THEN 'KUHP_LAMA'
      WHEN undang_undang='UU No. 1 Tahun 2023' THEN 'KUHP_BARU'
      ELSE 'UU_KHUSUS' END
    WHERE dasar_hukum IS NULL OR dasar_hukum=''`);
  db.exec(`UPDATE ref_tindak_pidana SET status = CASE WHEN dasar_hukum='KUHP_LAMA' THEN 'HISTORIS' ELSE 'AKTIF' END
    WHERE status IS NULL OR status=''`);
  db.exec(`UPDATE ref_tindak_pidana SET nama_baku = COALESCE(NULLIF(TRIM(tindak_pidana),''), perkara)
    WHERE nama_baku IS NULL OR nama_baku=''`);
  db.exec(`UPDATE ref_tindak_pidana SET berlaku_selesai='2026-01-01'
    WHERE dasar_hukum='KUHP_LAMA' AND status='HISTORIS' AND berlaku_selesai IS NULL`);
  db.exec(`UPDATE ref_tindak_pidana SET berlaku_mulai='2026-01-02'
    WHERE dasar_hukum='KUHP_BARU' AND status='AKTIF' AND berlaku_mulai IS NULL`);

  let semua = db.prepare('SELECT * FROM ref_tindak_pidana ORDER BY id').all();
  const petaKunci = new Map();
  for (const r of semua) {
    const k = kunciAlami(r);
    if (!petaKunci.has(k)) petaKunci.set(k, []);
    petaKunci.get(k).push(r);
  }
  const terpakai = new Set();
  const idSeed = new Map(); // kunci seed -> id baris
  const upd = db.prepare(`UPDATE ref_tindak_pidana SET perkara=?, pasal=?, undang_undang=?,
    aturan_uu=?, pasal_uu_perkara=?, kategori=?, kategori_nama=?, tindak_pidana=?,
    perlu_dilengkapi=?, nama_baku=?, dasar_hukum=?, ayat=?, status=?,
    berlaku_mulai=?, berlaku_selesai=?, huruf=?, deskripsi=? WHERE id=?`);
  const ins = db.prepare(`INSERT INTO ref_tindak_pidana (perkara,pasal,undang_undang,aturan_uu,
    pasal_uu_perkara,kategori,kategori_nama,tindak_pidana,perlu_dilengkapi,
    nama_baku,dasar_hukum,ayat,status,berlaku_mulai,berlaku_selesai,huruf,deskripsi)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const nilaiSeed = (s) => [s.perkara || null, s.pasal || null, s.undang_undang || null,
    s.undang_undang || null, pasalUuPerkara(s), s.kategori ?? null, s.kategori_nama || null,
    s.tindak_pidana || null, s.perlu_dilengkapi ? 1 : 0, s.nama_baku || null,
    s.dasar_hukum, s.ayat || null, s.status, s.berlaku_mulai || null, s.berlaku_selesai || null,
    s.huruf || null, s.deskripsi || (s.dasar_hukum === 'KUHP_BARU' ? (s.nama_baku || null) : null)];
  for (const s of seed) {
    let kandidat = (petaKunci.get(kunciAlami(s)) || []).find(r => !terpakai.has(r.id));
    if (!kandidat && s.cocok_lama) {
      const c = s.cocok_lama;
      kandidat = semua.find(r => !terpakai.has(r.id)
        && (c.perkara === undefined || String(r.perkara || '').toLowerCase() === String(c.perkara || '').toLowerCase())
        && (c.undang_undang === undefined || String(r.undang_undang || '') === String(c.undang_undang || ''))
        && (c.pasal === undefined || String(r.pasal || '') === String(c.pasal || '')));
    }
    if (!kandidat) {
      const info = ins.run(...nilaiSeed(s));
      const id = Number(info.lastInsertRowid);
      terpakai.add(id); idSeed.set(kunciAlami(s), id);
      hasil.tambah++;
      if (s.status === 'NONAKTIF') hasil.nonaktif++;
      continue;
    }
    terpakai.add(kandidat.id); idSeed.set(kunciAlami(s), kandidat.id);
    const baru = nilaiSeed(s);
    const lama = [kandidat.perkara, kandidat.pasal, kandidat.undang_undang, kandidat.aturan_uu,
      kandidat.pasal_uu_perkara, kandidat.kategori, kandidat.kategori_nama, kandidat.tindak_pidana,
      kandidat.perlu_dilengkapi, kandidat.nama_baku, kandidat.dasar_hukum, kandidat.ayat,
      kandidat.status, kandidat.berlaku_mulai, kandidat.berlaku_selesai,
      kandidat.huruf, kandidat.deskripsi];
    const berubah = baru.some((v, i) => String(v ?? '') !== String(lama[i] ?? ''));
    if (!berubah) { hasil.tetap++; continue; }
    upd.run(...baru, kandidat.id);
    if (s.status === 'NONAKTIF' && kandidat.status !== 'NONAKTIF') hasil.nonaktif++;
    else hasil.ubah++;
  }
  // Duplikat kunci alami yang tersisa (mis. Pasal 368 KUHP lama dua baris,
  // Pasal 448 KUHP baru dua baris): yang bukan baris seed -> NONAKTIF,
  // tidak dihapus fisik (mungkin terhubung data lama).
  semua = db.prepare('SELECT * FROM ref_tindak_pidana ORDER BY id').all();
  const kunciSeed = new Set(seed.map(kunciAlami));
  for (const r of semua) {
    if (terpakai.has(r.id) || !kunciSeed.has(kunciAlami(r))) continue;
    if (r.status !== 'NONAKTIF') {
      db.prepare("UPDATE ref_tindak_pidana SET status='NONAKTIF' WHERE id=?").run(r.id);
      hasil.duplikat_nonaktif++; hasil.nonaktif++;
    }
  }
  // Padanan: baris historis -> baris aktif padanannya. Ayat padanan yang
  // tidak punya baris tersendiri (mis. 474 ayat (3)) menunjuk baris
  // pasalnya; ayat persisnya tetap terbaca dari seed/dokumen perkara.
  semua = db.prepare('SELECT * FROM ref_tindak_pidana ORDER BY id').all();
  const cariTarget = (p) => {
    const persis = semua.find(r => r.dasar_hukum === p.dasar_hukum
      && String(r.undang_undang || '') === String(p.undang_undang || '')
      && String(r.pasal || '') === String(p.pasal || '')
      && String(r.ayat || '') === String(p.ayat || '')
      && String(r.huruf || '') === String(p.huruf || ''));
    if (persis) return persis;
    return semua.filter(r => r.dasar_hukum === p.dasar_hukum
      && String(r.undang_undang || '') === String(p.undang_undang || '')
      && String(r.pasal || '') === String(p.pasal || ''))
      .sort((a, b) => (a.status === 'AKTIF' ? 0 : 1) - (b.status === 'AKTIF' ? 0 : 1) || a.id - b.id)[0] || null;
  };
  for (const s of seed) {
    if (!s.padanan) continue;
    const dariId = idSeed.get(kunciAlami(s));
    const target = cariTarget(s.padanan);
    if (!dariId || !target) { hasil.padanan_hilang++; continue; }
    const kini = semua.find(r => r.id === dariId);
    if (kini && Number(kini.padanan_id) !== Number(target.id)) {
      db.prepare('UPDATE ref_tindak_pidana SET padanan_id=? WHERE id=?').run(target.id, dariId);
    }
    hasil.padanan++;
  }
  return hasil;
}

// ---------- tindak_pidana (dropdown nama) dirapikan ----------
// Isi pasal_lama/pasal_baru hanya bila jelas dari referensi.
const PASAL_NAMA_JELAS = {
  'pencurian': ['Pasal 362 KUHP lama', 'Pasal 476 KUHP UU 1/2023'],
  'penganiayaan': ['Pasal 351 KUHP lama', 'Pasal 466 KUHP UU 1/2023'],
  'penipuan': ['Pasal 378 KUHP lama', 'Pasal 492 KUHP UU 1/2023'],
  'penipuan/ perbuatan curang': ['Pasal 378 KUHP lama', 'Pasal 492 KUHP UU 1/2023'],
  'pengeroyokan': ['Pasal 170 KUHP lama', 'Pasal 262 KUHP UU 1/2023'],
  'kekerasan bersama terhadap orang/ barang': ['Pasal 170 KUHP lama', 'Pasal 262 KUHP UU 1/2023'],
  'penggelapan': ['Pasal 372 KUHP lama', 'Pasal 486 KUHP UU 1/2023'],
  'penggelapan dalam jabatan': ['Pasal 374 KUHP lama', 'Pasal 488 KUHP UU 1/2023'],
  'penadahan': ['Pasal 480 KUHP lama', 'Pasal 591 KUHP UU 1/2023'],
  'perjudian': ['Pasal 303 KUHP lama', 'Pasal 426 KUHP UU 1/2023'],
  'pembunuhan': ['Pasal 338 KUHP lama', 'Pasal 458 KUHP UU 1/2023'],
  'pemerasan': ['Pasal 368 KUHP lama', 'Pasal 482 KUHP UU 1/2023'],
  'pengancaman': ['Pasal 369 KUHP lama', 'Pasal 483 KUHP UU 1/2023'],
  'perampokan': ['Pasal 365 KUHP lama', 'Pasal 479 KUHP UU 1/2023'],
  'penculikan': ['Pasal 328 KUHP lama', 'Pasal 450 KUHP UU 1/2023'],
  'pembakaran': ['Pasal 187 KUHP lama', 'Pasal 308 KUHP UU 1/2023'],
  'perkosaan': ['Pasal 285 KUHP lama', 'Pasal 473 KUHP UU 1/2023'],
  'pemalsuan mata uang': ['Pasal 244 KUHP lama', 'Pasal 374 KUHP UU 1/2023'],
  'kelalaian menyebabkan kematian': ['Pasal 359 KUHP lama', 'Pasal 474 ayat (3) KUHP UU 1/2023'],
  'penyerangan dan perkelahian secara berkelompok': ['Pasal 358 KUHP lama', 'Pasal 472 KUHP UU 1/2023'],
  'perdagangan manusia/trafficking': ['Pasal 2 UU No. 21 Tahun 2007', 'Pasal 455 KUHP UU 1/2023'],
  'senjata api/ senjata tajam': ['Pasal 1-2 UU Darurat No. 12 Tahun 1951', 'Pasal 306-307 KUHP UU 1/2023'],
  'kepemilikan senjata tajam dan api': ['Pasal 1-2 UU Darurat No. 12 Tahun 1951', 'Pasal 306-307 KUHP UU 1/2023'],
  'laka lantas': ['Pasal 310 UU No. 22 Tahun 2009', 'Pasal 310 UU No. 22 Tahun 2009'],
  'narkotika (pengguna)': ['Pasal 127 UU No. 35 Tahun 2009', 'Pasal 127 UU No. 35 Tahun 2009'],
};
const normNama = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
function rapikanTindakPidana(db) {
  const hasil = { nama_duplikat: 0, baris_digabung: 0, klien_remap: 0, litmas_remap: 0, pasal_diisi: 0 };
  const tabel = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='tindak_pidana'").get();
  if (!tabel) return hasil;
  const rows = db.prepare('SELECT * FROM tindak_pidana ORDER BY id').all();
  const kanonis = new Map();
  for (const r of rows) {
    const k = normNama(r.nama);
    if (!kanonis.has(k)) kanonis.set(k, r);
  }
  const kolomFk = (t) => {
    try { return db.prepare(`PRAGMA table_info(${t})`).all().some(c => c.name === 'tindak_pidana_id'); }
    catch (e) { return false; }
  };
  for (const r of rows) {
    const kan = kanonis.get(normNama(r.nama));
    if (kan.id === r.id) continue;
    hasil.baris_digabung++;
    if (kolomFk('klien')) hasil.klien_remap += db.prepare('UPDATE klien SET tindak_pidana_id=? WHERE CAST(tindak_pidana_id AS INTEGER)=?').run(kan.id, r.id).changes;
    if (kolomFk('litmas')) hasil.litmas_remap += db.prepare('UPDATE litmas SET tindak_pidana_id=? WHERE CAST(tindak_pidana_id AS INTEGER)=?').run(kan.id, r.id).changes;
    // Lengkapi kanonis dari duplikat bila kanonis masih kosong.
    if (!kan.pasal_lama && r.pasal_lama) { db.prepare('UPDATE tindak_pidana SET pasal_lama=? WHERE id=?').run(r.pasal_lama, kan.id); kan.pasal_lama = r.pasal_lama; }
    if (!kan.pasal_baru && r.pasal_baru) { db.prepare('UPDATE tindak_pidana SET pasal_baru=? WHERE id=?').run(r.pasal_baru, kan.id); kan.pasal_baru = r.pasal_baru; }
    db.prepare('DELETE FROM tindak_pidana WHERE id=?').run(r.id);
  }
  hasil.nama_duplikat = hasil.baris_digabung;
  // Lima nama seed dasar harus ada (DB fresh: baris migrasi lama
  // menempati id 1-34 lebih dulu sehingga seed dasar terlewat).
  const DASAR = [
    ['Pencurian', 'Harta Benda'], ['Penganiayaan', 'Terhadap Orang'],
    ['Penipuan', 'Harta Benda'], ['Narkotika (pengguna)', 'Narkotika'],
    ['Pengeroyokan', 'Terhadap Orang'],
  ];
  for (const [nama, kategori] of DASAR) {
    if (!kanonis.has(normNama(nama))) {
      const jelas = PASAL_NAMA_JELAS[normNama(nama)] || [null, null];
      db.prepare('INSERT INTO tindak_pidana (nama, pasal_lama, pasal_baru, kategori) VALUES (?,?,?,?)')
        .run(nama, jelas[0], jelas[1], kategori);
      hasil.pasal_diisi++;
    }
  }
  for (const r of db.prepare('SELECT * FROM tindak_pidana ORDER BY id').all()) {
    const jelas = PASAL_NAMA_JELAS[normNama(r.nama)];
    if (!jelas) continue;
    const [lama, baru] = jelas;
    // Perbaiki seed salah 170->469 dan isi yang kosong; nilai lain yang
    // sudah terisi tidak ditimpa.
    const lamaBaru = (!r.pasal_lama || /469/.test(r.pasal_lama)) ? lama : r.pasal_lama;
    const baruBaru = (!r.pasal_baru || /469/.test(r.pasal_baru)) ? baru : r.pasal_baru;
    if (lamaBaru !== r.pasal_lama || baruBaru !== r.pasal_baru) {
      db.prepare('UPDATE tindak_pidana SET pasal_lama=?, pasal_baru=? WHERE id=?').run(lamaBaru, baruBaru, r.id);
      hasil.pasal_diisi++;
    }
  }
  return hasil;
}

// ---------- Penyesuaian data klien/Litmas (skrip dry-run/apply) ----------
function parsePasalTeks(teks) {
  const t = String(teks || '').trim();
  if (!t || /^(no\.?|#value!|darurat|uu|-)$/i.test(t)) return null;
  const bersih = t.replace(/^pasal\s+/i, '');
  const m = bersih.match(/^(\d+)([A-Za-z])?\b/);
  if (!m) return null;
  const pasal = (m[1] + (m[2] || '')).toUpperCase();
  let ayat = null;
  const ma = bersih.match(/ayat\s*\(?\s*(\d+|[a-z])\s*\)?/i) || bersih.match(/^\d+[A-Za-z]?\s*\(\s*(\d+)\s*\)/);
  if (ma) ayat = String(ma[1]).toLowerCase();
  // Lebih dari satu pasal (jo/dan/&/garis miring berangka) = tidak
  // diputuskan otomatis.
  const multi = /\bjo\.?\b|\bdan\b|&/i.test(bersih) && /\d/.test(bersih.slice(m[0].length));
  return { pasal, ayat, multi, mentah: t };
}
function tahunNoreg(no) {
  const s = String(no || '').trim();
  let m = s.match(/^LIT-((?:19|20)\d{2})(?:-|$)/);
  if (m) return Number(m[1]);
  m = s.match(/(?:^|[/-])((?:19|20)\d{2})(?:-\d{1,4})?$/);
  return m ? Number(m[1]) : null;
}
// Rencana penyesuaian tanpa menulis. DB dianggap sudah dimigrasi v1.44
// (seed terpasang); skrip CLI menyiapkan salinan sementara untuk dry-run.
function rencanaPenyesuaian(db) {
  const refRows = db.prepare('SELECT * FROM ref_tindak_pidana ORDER BY id').all();
  const refById = new Map(refRows.map(r => [Number(r.id), r]));
  const tpRows = db.prepare('SELECT * FROM tindak_pidana ORDER BY id').all();
  const tpById = new Map(tpRows.map(r => [Number(r.id), r]));
  const tpByNama = new Map(tpRows.map(r => [normNama(r.nama), r]));
  const kandidatPasal = new Map();
  for (const r of refRows) {
    if (!r.pasal || r.status === 'NONAKTIF') continue;
    const k = String(r.pasal).toUpperCase();
    if (!kandidatPasal.has(k)) kandidatPasal.set(k, []);
    kandidatPasal.get(k).push(r);
  }
  const namaTarget = (ref) => ref.perkara || ref.tindak_pidana || ref.nama_baku;
  const cocokNama = (tpNama, ref) => {
    if (!tpNama) return false;
    const n = normNama(tpNama);
    return [ref.perkara, ref.tindak_pidana, ref.nama_baku].some(x => normNama(x) === n);
  };
  const keluargaUU = (refKandidat, refLama) => {
    if (!refLama || !refLama.undang_undang || !refKandidat.undang_undang) return false;
    const a = String(refKandidat.undang_undang), b = String(refLama.undang_undang);
    return a.includes(b) || b.includes(a)
      || normNama(refKandidat.perkara) === normNama(refLama.perkara);
  };
  const kategori = {
    nama_kosong_diisi: 0, nama_diperbaiki: 0, pasal_diisi_diperbaiki: 0,
    ref_diisi_diperbaiki: 0, ambigu_ditahan: 0, tidak_ditemukan_ditahan: 0,
    pasal_kosong_ditahan: 0, koreksi_tanggal_litmas: 0,
  };
  const perTabel = {};
  const perubahan = []; // {tabel,id,kolom:{...},namaBaru?}
  const contohAmbigu = [];
  const namaBaruDibutuhkan = new Set();

  for (const tabel of ['klien', 'litmas']) {
    const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
    if (!cols.includes('pasal')) continue;
    const saringArsip = cols.includes('arsip_pada') ? 'WHERE arsip_pada IS NULL' : '';
    const rows = db.prepare(`SELECT id, pasal, tindak_pidana_id, ref_tindak_pidana_id FROM ${tabel} ${saringArsip} ORDER BY id`).all();
    perTabel[tabel] = { total: rows.length, berubah: 0, ambigu: 0 };
    for (const row of rows) {
      const parsed = parsePasalTeks(row.pasal);
      const refLama = row.ref_tindak_pidana_id ? refById.get(Number(row.ref_tindak_pidana_id)) : null;
      const tpLama = row.tindak_pidana_id ? tpById.get(Number(row.tindak_pidana_id)) : null;
      let kandidat = null, alasanTahan = null, pasalDariRef = false;
      if (parsed && parsed.multi) {
        alasanTahan = 'pasal majemuk';
      } else if (!parsed) {
        if (refLama && refLama.pasal && refLama.status !== 'NONAKTIF') { kandidat = refLama; pasalDariRef = true; }
        else alasanTahan = 'pasal kosong/rusak tanpa referensi berpasal';
      } else {
        let cands = (kandidatPasal.get(parsed.pasal) || []).filter(r =>
          !parsed.ayat || !r.ayat || String(r.ayat).toLowerCase() === parsed.ayat);
        const persis = cands.filter(r => parsed.ayat && String(r.ayat || '').toLowerCase() === parsed.ayat);
        if (!cands.length) {
          alasanTahan = 'pasal tidak ada di referensi';
        } else if (refLama && refLama.pasal && String(refLama.pasal).toUpperCase() === parsed.pasal
          && refLama.status !== 'NONAKTIF') {
          kandidat = refLama;
        } else if (refLama && refLama.pasal && String(refLama.pasal).toUpperCase() !== parsed.pasal) {
          // Pasal teks vs referensi bentrok: yang didukung nama tindak
          // pidana yang menang; tanpa dukungan -> tahan.
          const dukungTeks = cands.filter(r => cocokNama(tpLama && tpLama.nama, r));
          if (dukungTeks.length === 1 && !cocokNama(tpLama && tpLama.nama, refLama)) kandidat = dukungTeks[0];
          else if (cocokNama(tpLama && tpLama.nama, refLama) && refLama.status !== 'NONAKTIF') { kandidat = refLama; pasalDariRef = true; }
          else alasanTahan = 'pasal teks dan referensi bentrok';
        } else {
          let saring = cands;
          if (refLama) {
            const k = saring.filter(r => keluargaUU(r, refLama));
            if (k.length) saring = k;
          }
          if (saring.length > 1 && tpLama) {
            const k = saring.filter(r => cocokNama(tpLama.nama, r));
            if (k.length) saring = k;
          }
          if (saring.length > 1 && persis.length === 1 && saring.includes(persis[0])
            && !saring.some(r => r !== persis[0] && refLama && keluargaUU(r, refLama))) saring = persis;
          if (saring.length === 1) kandidat = saring[0];
          else if (saring.length > 1 && new Set(saring.map(r => normNama(namaTarget(r)))).size === 1) {
            // Beberapa baris, satu nama yang sama (mis. Pasal 81 Anak
            // ayat (1) historis vs ayat (2) aktif): nama jelas; data
            // lama menunjuk baris historisnya, bukan menebak ayat aktif.
            const hist = saring.filter(r => r.status === 'HISTORIS');
            kandidat = hist.length === 1 ? hist[0] : saring[0];
          } else alasanTahan = 'pasal ada di lebih dari satu aturan';
        }
      }
      if (!kandidat) {
        if (alasanTahan === 'pasal tidak ada di referensi') kategori.tidak_ditemukan_ditahan++;
        else if (alasanTahan && alasanTahan.startsWith('pasal kosong')) kategori.pasal_kosong_ditahan++;
        else kategori.ambigu_ditahan++;
        perTabel[tabel].ambigu++;
        if (contohAmbigu.length < 15 && !(alasanTahan && alasanTahan.startsWith('pasal kosong'))) contohAmbigu.push({
          tabel, id: row.id, pasal: row.pasal || null,
          tindak_pidana: tpLama ? tpLama.nama : null,
          referensi: refLama ? `${refLama.perkara || ''} ${refLama.pasal ? 'Pasal ' + refLama.pasal : ''} ${refLama.undang_undang || ''}`.trim() : null,
          alasan: alasanTahan,
        });
        continue;
      }
      const target = namaTarget(kandidat);
      const kolom = {};
      if (!tpLama) { kategori.nama_kosong_diisi++; kolom.nama = target; }
      else if (normNama(tpLama.nama) !== normNama(target)) { kategori.nama_diperbaiki++; kolom.nama = target; }
      if (kolom.nama && !tpByNama.has(normNama(kolom.nama))) namaBaruDibutuhkan.add(kolom.nama);
      if (pasalDariRef) {
        kategori.pasal_diisi_diperbaiki++;
        kolom.pasal = kandidat.pasal + (kandidat.ayat ? ` ayat (${kandidat.ayat})` : '');
      }
      if (!refLama || Number(refLama.id) !== Number(kandidat.id)) {
        kategori.ref_diisi_diperbaiki++;
        kolom.ref_tindak_pidana_id = kandidat.id;
      }
      if (Object.keys(kolom).length) {
        perubahan.push({ tabel, id: row.id, kolom });
        perTabel[tabel].berubah++;
      }
    }
  }
  // Koreksi tanggal mustahil Litmas: tahun tgl_permintaan beda dari tahun
  // noreg, bulan cocok segmen romawi noreg, dan mengganti tahunnya ke
  // tahun noreg menghasilkan tanggal <= tgl_diterima (cth.
  // 66/Lit.CB/08/VII/2025: 2027-07-03 -> 2025-07-03, diterima 2025-07-07).
  const ROMAWI = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
  const koreksiTanggal = [];
  try {
    const rows = db.prepare("SELECT id, no_permintaan, tgl_permintaan, tgl_diterima FROM litmas WHERE tgl_permintaan IS NOT NULL AND tgl_permintaan<>'' ORDER BY id").all();
    for (const r of rows) {
      const thNoreg = tahunNoreg(r.no_permintaan);
      const m = String(r.tgl_permintaan).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!thNoreg || !m || Number(m[1]) === thNoreg) continue;
      const seg = String(r.no_permintaan).split('/');
      const romawi = seg.length >= 2 ? ROMAWI[String(seg[seg.length - 2]).toUpperCase()] : null;
      if (romawi && romawi !== Number(m[2])) continue;
      const terkoreksi = `${thNoreg}-${m[2]}-${m[3]}`;
      // Hanya yang mustahil: tanggal permintaan sesudah tanggal
      // diterima. Selisih tahun ke belakang tidak dikoreksi (bisa sah).
      if (!r.tgl_diterima || String(r.tgl_permintaan).slice(0, 10) <= String(r.tgl_diterima).slice(0, 10)) continue;
      if (terkoreksi > String(r.tgl_diterima).slice(0, 10)) continue;
      koreksiTanggal.push({ id: r.id, no_permintaan: r.no_permintaan, dari: r.tgl_permintaan, menjadi: terkoreksi, tgl_diterima: r.tgl_diterima || null });
    }
  } catch (e) { /* tabel litmas belum ada */ }
  kategori.koreksi_tanggal_litmas = koreksiTanggal.length;
  return { kategori, perTabel, perubahan, contohAmbigu, koreksiTanggal, namaBaru: [...namaBaruDibutuhkan] };
}
function terapkanRencanaPenyesuaian(db, rencana) {
  const tpByNama = new Map(db.prepare('SELECT * FROM tindak_pidana ORDER BY id').all()
    .map(r => [normNama(r.nama), r]));
  for (const nama of rencana.namaBaru) {
    if (tpByNama.has(normNama(nama))) continue;
    const info = db.prepare("INSERT INTO tindak_pidana (nama, kategori) VALUES (?, 'Referensi v1.44')").run(nama);
    tpByNama.set(normNama(nama), { id: Number(info.lastInsertRowid), nama });
  }
  let berubah = 0;
  for (const p of rencana.perubahan) {
    const set = [], vals = [];
    if (p.kolom.nama) { set.push('tindak_pidana_id=?'); vals.push(tpByNama.get(normNama(p.kolom.nama)).id); }
    if (p.kolom.pasal) { set.push('pasal=?'); vals.push(p.kolom.pasal); }
    if (p.kolom.ref_tindak_pidana_id) { set.push('ref_tindak_pidana_id=?'); vals.push(p.kolom.ref_tindak_pidana_id); }
    if (!set.length) continue;
    berubah += db.prepare(`UPDATE ${p.tabel} SET ${set.join(', ')} WHERE id=?`).run(...vals, p.id).changes;
  }
  for (const k of rencana.koreksiTanggal) {
    berubah += db.prepare('UPDATE litmas SET tgl_permintaan=? WHERE id=? AND tgl_permintaan=?')
      .run(k.menjadi, k.id, k.dari).changes;
  }
  return berubah;
}

module.exports = {
  muatSeedRef, kunciAlami, pastikanKolomRef, terapkanSeedRef,
  rapikanTindakPidana, parsePasalTeks, tahunNoreg,
  rencanaPenyesuaian, terapkanRencanaPenyesuaian, normNama,
};
