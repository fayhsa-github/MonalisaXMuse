'use strict';
// v4.90 — Daftar Klien tidak membingungkan (Fayhsa 31 Des
// 2026 11:47 WIB): satu klien satu baris, kolomnya Layanan
// (bukan Program), labelnya menyebut layanan yang sedang
// berjalan — Litmas Reintegrasi / Pendampingan sebelum
// Aktif Bimbingan, Pembimbingan PB/CB/Diversi sesudah
// Aktif Bimbingan. Satu sumber label untuk Daftar Klien
// dan kepala Profil Klien 360.

const PROGRAM_REINTEGRASI = new Set(['PB', 'CB', 'CMB',
  'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3']);
const PROGRAM_PEMBIMBINGAN = new Set(['PB', 'CB', 'CMB',
  'DIVERSI', 'LATIHAN_KERJA']);
const LABEL_PROGRAM = {
  PB: 'PB', CB: 'CB', CMB: 'CMB', DIVERSI: 'Diversi',
  ASIMILASI: 'Asimilasi', ASIMILASI_PIHAK3: 'Asimilasi',
  ASIMILASI_NON_PIHAK3: 'Asimilasi',
  SIDANG: 'Sidang Pengadilan',
  PERADILAN_ANAK: 'Sidang Pengadilan',
  PERADILAN_DEWASA: 'Sidang Pengadilan',
  DIVERSI_PENGADILAN: 'Diversi Pengadilan',
  PENDAMPINGAN: 'Pendampingan', PENGAWASAN: 'Pengawasan',
  KERJA_SOSIAL: 'Kerja Sosial', AFTER_CARE: 'After Care',
  LATIHAN_KERJA: 'Latihan Kerja Anak',
};

function kode(v) {
  return String(v || '').trim().toUpperCase();
}
function tanggal(v) {
  const t = String(v || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}
// Label Litmas dari jenis/programnya: reintegrasi disebut
// lengkap, sidang disebut Sidang Pengadilan — tidak pernah
// label mentah "SIDANG" atau "PB" saja sebelum aktif.
function labelLitmasV490(jenis) {
  const j = kode(jenis);
  if (!j) return null;
  if (PROGRAM_REINTEGRASI.has(j)) {
    return 'Litmas Reintegrasi ' + LABEL_PROGRAM[j];
  }
  if (j === 'DIVERSI') return 'Litmas Diversi';
  if (LABEL_PROGRAM[j]) return 'Litmas ' + LABEL_PROGRAM[j];
  return 'Litmas ' + j.replace(/_/g, ' ').toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}
function labelPembimbinganV490(program) {
  const p = kode(program);
  if (p === 'LATIHAN_KERJA') {
    return 'Pembimbingan Latihan Kerja Anak';
  }
  if (PROGRAM_PEMBIMBINGAN.has(p)) {
    return 'Pembimbingan ' + LABEL_PROGRAM[p];
  }
  return null;
}
function labelLayananLainV490(program) {
  const p = kode(program);
  if (['PENDAMPINGAN', 'PENGAWASAN', 'KERJA_SOSIAL',
    'AFTER_CARE'].includes(p)) return LABEL_PROGRAM[p];
  return null;
}

// Fakta dari server: keaktifan turunan, kedudukan (jenis/
// program/status/tgl_akhir), litmas (jenis_litmas/status),
// pendampingan (status), jenis_program klien (cadangan
// data lama), hariIni. Hasil: daftar label unik urut
// pembimbingan aktif -> pendampingan -> litmas -> layanan
// lain; kosong jujur bila tidak ada layanan tercatat.
function labelLayananDaftarV490(fakta) {
  const f = fakta || {};
  const hariIni = tanggal(f.hariIni)
    || new Date().toISOString().slice(0, 10);
  const keaktifan = String(f.keaktifan || '');
  const kedudukan = Array.isArray(f.kedudukan)
    ? f.kedudukan : [];
  const litmas = Array.isArray(f.litmas) ? f.litmas : [];
  const pendampingan = Array.isArray(f.pendampingan)
    ? f.pendampingan : [];
  const label = [];
  const tambah = (x) => {
    if (x && !label.includes(x)) label.push(x);
  };
  const berjalan = (x) => {
    if (!x || String(x.status || '') !== 'Aktif') return false;
    const akhir = tanggal(x.tgl_akhir);
    return !akhir || akhir >= hariIni;
  };

  // 1) Pembimbingan hanya bila klien Aktif Bimbingan dan
  // episode-nya bertanggal berakhir yang belum lewat
  // (tanpa tanggal berakhir tidak dihitung berjalan).
  if (keaktifan === 'aktif') {
    for (const x of kedudukan) {
      if (String(x.jenis || '').startsWith('Litmas')) continue;
      if (!berjalan(x) || !tanggal(x.tgl_akhir)) continue;
      tambah(labelPembimbinganV490(x.program));
    }
    if (!label.length) {
      tambah(labelPembimbinganV490(f.jenisProgram));
    }
  }
  // 2) Pendampingan berjalan (layanan sendiri, bisa
  // bersamaan dengan Litmas/Pembimbingan).
  if (pendampingan.some(p =>
    String(p && p.status || '') !== 'Selesai')) {
    tambah('Pendampingan');
  }
  if (kedudukan.some(x => berjalan(x)
    && kode(x.program) === 'PENDAMPINGAN')) {
    tambah('Pendampingan');
  }
  // 3) Litmas berjalan; Litmas selesai historis hanya
  // jadi label bila belum ada label lain (arsip/riwayat).
  const litmasBerjalan = litmas.filter(l =>
    ['Masuk', 'Diproses'].includes(String(l && l.status || '')));
  for (const l of litmasBerjalan) {
    tambah(labelLitmasV490(l.jenis_litmas));
  }
  for (const x of kedudukan) {
    if (!berjalan(x)) continue;
    if (String(x.jenis || '').startsWith('Litmas')) {
      tambah(labelLitmasV490(x.program));
    }
  }
  // 4) Layanan lain berjalan.
  for (const x of kedudukan) {
    if (berjalan(x)) tambah(labelLayananLainV490(x.program));
  }
  // 5) Cadangan data lama: belum aktif berprogram
  // reintegrasi = Litmas Reintegrasi (bukan PB/CB saja);
  // berakhir = riwayat pembimbingannya; selain itu
  // label Litmas/layanan dari program tercatat.
  if (!label.length) {
    const p = kode(f.jenisProgram);
    if (keaktifan === 'berakhir') {
      tambah(labelPembimbinganV490(p)
        || labelLitmasV490(p) || labelLayananLainV490(p));
    } else if (litmas.length) {
      tambah(labelLitmasV490(litmas[0].jenis_litmas));
    } else if (pendampingan.length) {
      tambah('Pendampingan');
    } else {
      tambah(labelLitmasV490(p) || labelLayananLainV490(p));
    }
  }
  return label;
}

module.exports = {
  labelLayananDaftarV490, labelLitmasV490,
  labelPembimbinganV490,
};
