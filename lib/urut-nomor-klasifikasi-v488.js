'use strict';
// v4.88 — urutan nomor persuratan per kode klasifikasi lengkap
// (Fayhsa 31 Des 2026 10:34 WIB): PK.07.01 nomor urutnya
// sendiri, SA.02.03 sendiri, begitu juga semua klasifikasi —
// kunci urutan adalah kode klasifikasi 3 tingkatnya (kode
// 2 tingkat resmi seperti KS.03 memakai kodenya sendiri),
// bukan baris jenis_id. Baris lama jenis duplikat berkode sama,
// klasifikasi kosong/rusak, atau kode jenis yang pernah diubah
// tidak memecah urutan: nomor yang sudah terbit ikut terbaca.

function normalisasiKodeKlasifikasiV488(kode) {
  return String(kode == null ? '' : kode).trim().toUpperCase()
    .replace(/\s+/g, '');
}

// Kode klasifikasi resmi: 2 huruf + 1-2 kelompok 2 angka
// (PK.07.01 tiga tingkat, KS.03 dua tingkat).
function kodeKlasifikasiSahV488(kode) {
  return /^[A-Z]{2}(\.\d{2}){1,2}$/
    .test(normalisasiKodeKlasifikasiV488(kode));
}

// Baca kode klasifikasi + nomor urut dari nomor terbit, mis.
// WP.10.PAS.8/T/PK.07.01/1212/2026 -> { kode:'PK.07.01', urut:1212 }
// WP.10.PAS.8/SA.02.03/7 -> { kode:'SA.02.03', urut:7 }
function kodeUrutDariNomorV488(nomor) {
  const seg = String(nomor == null ? '' : nomor).split('/')
    .map(s => s.trim());
  for (let i = 0; i < seg.length - 1; i++) {
    const kode = normalisasiKodeKlasifikasiV488(seg[i]);
    if (kodeKlasifikasiSahV488(kode) && /^\d+$/.test(seg[i + 1])) {
      return { kode, urut: Number(seg[i + 1]) };
    }
  }
  return null;
}

// Urut terbesar satu kode dari baris-baris buku. berTahun:
// hanya baris tahun itu (Surat Keluar ber-tahun mulai lagi
// tiap tahun); tanpa tahun: lintas tahun (Surat Perintah).
// Baris cocok bila kolom klasifikasinya kode itu ATAU nomor
// terbitnya berkode itu (anti dobel untuk data lama).
function urutTerbesarKlasifikasiV488(rows, kode, tahun, berTahun) {
  const target = normalisasiKodeKlasifikasiV488(kode);
  if (!target) return 0;
  let maks = 0;
  for (const r of rows || []) {
    if (!r) continue;
    if (berTahun && Number(r.tahun) !== Number(tahun)) continue;
    const dariNomor = kodeUrutDariNomorV488(r.nomor);
    const cocokKolom =
      normalisasiKodeKlasifikasiV488(r.klasifikasi) === target;
    const cocokNomor = !!dariNomor && dariNomor.kode === target;
    if (!cocokKolom && !cocokNomor) continue;
    const urutKolom = Number(r.urut) || 0;
    const urutNomor = cocokNomor ? dariNomor.urut : 0;
    maks = Math.max(maks, urutKolom, urutNomor);
  }
  return maks;
}

// Peta urut terbesar semua kode sekali jalan (untuk daftar
// klasifikasi): kunci 'KODE' lintas tahun + 'KODE|TAHUN'.
function petaUrutTerbesarV488(rows) {
  const peta = new Map();
  const naikkan = (kunci, urut) => {
    if (urut > (peta.get(kunci) || 0)) peta.set(kunci, urut);
  };
  for (const r of rows || []) {
    if (!r) continue;
    const dariNomor = kodeUrutDariNomorV488(r.nomor);
    const kodeKolom = normalisasiKodeKlasifikasiV488(r.klasifikasi);
    const pasangan = [];
    if (kodeKolom) pasangan.push([kodeKolom, Number(r.urut) || 0]);
    if (dariNomor) pasangan.push([dariNomor.kode, dariNomor.urut]);
    for (const [kode, urut] of pasangan) {
      if (!kode || !urut) continue;
      naikkan(kode, urut);
      if (r.tahun) naikkan(kode + '|' + Number(r.tahun), urut);
    }
  }
  return peta;
}

function urutBerikutnyaDariPetaV488(peta, kode, tahun, berTahun) {
  const target = normalisasiKodeKlasifikasiV488(kode);
  const kunci = berTahun ? target + '|' + Number(tahun) : target;
  return ((peta && peta.get(kunci)) || 0) + 1;
}

module.exports = {
  normalisasiKodeKlasifikasiV488,
  kodeKlasifikasiSahV488,
  kodeUrutDariNomorV488,
  urutTerbesarKlasifikasiV488,
  petaUrutTerbesarV488,
  urutBerikutnyaDariPetaV488,
};
