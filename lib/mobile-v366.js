'use strict';
// v3.66 — profil mobile foto + seksi (Fayhsa 24 Des 2026
// 22:21 WIB "Iya"): endpoint profil mobile mengirim foto
// profil pengguna sendiri + label seksi. Helper murni:
// label seksi dari kode existing (BKA/BKD), selain itu
// null jujur — PK tanpa seksi tercatat tidak dikarang.
function labelSeksiV366(seksi) {
  if (seksi === 'BKA') return 'Seksi Bimbingan Klien Anak (BKA)';
  if (seksi === 'BKD') return 'Seksi Bimbingan Klien Dewasa (BKD)';
  return null;
}
function kodeSeksiV366(u, peranTambahan) {
  if (u && labelSeksiV366(u.seksi)) return u.seksi;
  for (const t of peranTambahan || []) {
    if (t && labelSeksiV366(t.seksi)) return t.seksi;
  }
  return null;
}
module.exports = { labelSeksiV366, kodeSeksiV366 };
