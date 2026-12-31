'use strict';
// v5.13 — Paket 2 audit: SATU SUMBER status (Fayhsa
// 31 Des 2026 15:38 WIB "lanjut" sesudah Paket 1 v5.12).
//
// Audit menemukan status tugas tampil turunan tetapi
// filter/hitungan/urutan Tugas Saya membaca status
// tersimpan, Mona menghitung Litmas berjalan dari status
// tersimpan saja (Litmas draft selesai menunggu
// anev/TPP/Srikandi hilang), dan checkpoint layanan
// non-Litmas berhenti bukan di action penutupnya.
//
// Keputusan murni tinggal di sini:
// - statusTugasTurunanV513: BARU/DIPROSES/SELESAI satu
//   definisi dari fakta episode (tampilan, filter,
//   hitungan, urutan, Beranda, Mona, Mobile sama).
// - litmasBerjalanSQLV513: predikat SQL Litmas berjalan
//   dibangkitkan satu tempat (Beranda, publik, menu
//   Litmas, Mona membaca teks predikat yang sama).
// Pengambilan fakta database tetap di server.js.

// fakta: { statusTersimpan, adaLitmas, selesaiFinal,
//          otomatisSelesai, layanan }
function statusTugasTurunanV513(fakta) {
  const f = fakta || {};
  const tersimpan = f.statusTersimpan || 'BARU';
  if (f.adaLitmas) {
    // Litmas selesai hanya laporan final Srikandi
    // ter-upload; tersimpan SELESAI sebelum itu (draft)
    // tampil DIPROSES lagi.
    if (f.selesaiFinal) return 'SELESAI';
    return tersimpan === 'SELESAI' ? 'DIPROSES' : tersimpan;
  }
  if (f.otomatisSelesai) return 'SELESAI';
  // Pendampingan selesai manual lama tanpa action
  // penutup dipulihkan DIPROSES (v4.70); layanan lain
  // riwayat tersimpan SELESAI tidak dibuka lagi.
  if (tersimpan === 'SELESAI' && f.layanan === 'PENDAMPINGAN')
    return 'DIPROSES';
  return tersimpan;
}

// Predikat Litmas berjalan satu sumber. alias = alias
// tabel litmas di query pemanggil. opsi:
//   punyaTugasSQL(idExpr), finalSQL(idExpr): helper SQL
//     server yang sudah ada (satu definisi masing-masing)
//   laluSQL: predikat Litmas lalu/historis (alias l)
//   laluBolehBertugas: Litmas lalu Masuk/Diproses yang
//     punya tugas tetap berjalan (gerbang satu Litmas
//     v5.12); hitungan Beranda/Mona/publik tidak.
function litmasBerjalanSQLV513(alias, opsi) {
  const a = alias || 'l';
  const o = opsi || {};
  const punyaTugas = o.punyaTugasSQL(`${a}.id`);
  const final = o.finalSQL(`${a}.id`);
  const lalu = o.laluSQL || '0';
  const masukDiproses = o.laluBolehBertugas
    ? `(${a}.status IN ('Masuk','Diproses') AND (NOT ${lalu} OR ${punyaTugas}))`
    : `(${a}.status IN ('Masuk','Diproses') AND NOT ${lalu})`;
  return `(${masukDiproses}
    OR (${a}.status='Selesai' AND ${punyaTugas} AND NOT ${final}))`;
}

module.exports = { statusTugasTurunanV513, litmasBerjalanSQLV513 };
