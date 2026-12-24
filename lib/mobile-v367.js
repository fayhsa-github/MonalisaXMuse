'use strict';
// v3.67 — API mobile ringan (Fayhsa 24 Des 2026 23:08 WIB
// menu Klien berat, 23:11 WIB Tailscale mati tetap gagal =
// query daftar 100 baris status turunan melewati batas
// waktu aplikasi): paginasi daftar klien + panggilan awal
// gabungan. Helper murni parameter paginasi: limit bawaan
// 30, maks 100, offset tidak negatif; nilai rusak jatuh ke
// bawaan, bukan error.
function paginasiV367(query) {
  const q = query || {};
  let limit = parseInt(q.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 30;
  if (limit > 100) limit = 100;
  let offset = parseInt(q.offset, 10);
  if (!Number.isFinite(offset) || offset < 0) offset = 0;
  return { limit, offset };
}
module.exports = { paginasiV367 };
