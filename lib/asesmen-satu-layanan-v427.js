// v4.27 — asesmen per layanan satu saja (Fayhsa 29 Des 2026
// 11:47 WIB): satu episode layanan (kedudukan) satu asesmen
// RRI/Kriminogenik/ISPN. Simpan ulang memperbarui baris yang
// sama; data dobel lama tampil satu terbaru, riwayatnya tidak
// dihapus. Fungsi murni agar bisa diuji tanpa server.
'use strict';

// rows urut id DESC (terbaru dulu) dari server; tetap aman
// untuk urutan apa pun: yang id terbesar per kedudukan menang.
function terbaruPerLayananV427(rows) {
  const peta = new Map();
  for (const r of rows || []) {
    if (!r || r.kedudukan_id === null || r.kedudukan_id === undefined) continue;
    const kunci = String(r.kedudukan_id);
    const ada = peta.get(kunci);
    if (!ada) {
      peta.set(kunci, { row: r, jumlah: 1 });
    } else {
      ada.jumlah += 1;
      if (Number(r.id) > Number(ada.row.id)) ada.row = r;
    }
  }
  return [...peta.values()]
    .map(x => ({ ...x.row, jumlah_baris_layanan: x.jumlah,
      jumlah_dobel_lama: x.jumlah - 1 }))
    .sort((a, b) => Number(b.id) - Number(a.id));
}

function layananBelumAsesmenV427(layanan, daftar) {
  const sudah = new Set((daftar || []).map(a => String(a.kedudukan_id)));
  return (layanan || []).filter(l => !sudah.has(String(l.id)));
}

function asesmenUntukLayananV427(daftar, kedudukanId) {
  if (kedudukanId === null || kedudukanId === undefined || kedudukanId === '') return null;
  return (daftar || []).find(a => String(a.kedudukan_id) === String(kedudukanId)) || null;
}

module.exports = { terbaruPerLayananV427, layananBelumAsesmenV427, asesmenUntukLayananV427 };
