'use strict';
// v4.39 — filter + paginasi menu Registrasi (Fayhsa 29 Des
// 2026 18:59 WIB). Modul murni: status turunan tahap, tahun
// diterima, penyaringan, opsi filter, dan paginasi satu
// sumber untuk server + test. Scope peran tetap di server.
const STATUS_REGISTRASI_V439 = [
  ['BERJALAN', 'Berjalan'],
  ['SELESAI', 'Selesai'],
  ['DITOLAK', 'Ditolak'],
  ['DIBATALKAN', 'Dibatalkan'],
];
function statusRegistrasiV439(r) {
  const t = String((r && r.tahap) || '').toUpperCase();
  if (t === 'SELESAI') return 'SELESAI';
  if (t === 'DITOLAK') return 'DITOLAK';
  if (t === 'DIBATALKAN') return 'DIBATALKAN';
  return 'BERJALAN';
}
function tahunRegistrasiV439(r) {
  const s = String((r && (r.tgl_diterima || r.created_at)) || '');
  const m = s.match(/^(\d{4})/);
  return m ? m[1] : '';
}
function cocokCariRegistrasiV439(r, q) {
  const cari = String(q || '').trim().toLowerCase();
  if (!cari) return true;
  return [r.klien_nama, r.klien_no_registrasi, r.klien_no_register_lama,
    r.no_registrasi_tampil, r.penjamin_nama, r.penjamin_hubungan,
    r.layanan_jenis, r.layanan_program, r.pemohon, r.pk_nama,
    r.petugas_penerima]
    .some(x => String(x || '').toLowerCase().includes(cari));
}
function saringRegistrasiV439(rows, f) {
  const filter = f || {};
  return (rows || []).filter(r =>
    cocokCariRegistrasiV439(r, filter.q)
    && (!filter.kategori || (filter.kategori === 'TANPA'
      ? !r.klien_kategori : r.klien_kategori === filter.kategori))
    && (!filter.status || statusRegistrasiV439(r) === filter.status)
    && (!filter.tahap || r.tahap === filter.tahap
      || (filter.tahap === 'DITERIMA'
        && ['DITERIMA', 'VERIFIKASI_DOKUMEN'].includes(r.tahap)))
    && (!filter.jenis_masuk || r.jenis_masuk === filter.jenis_masuk)
    && (!filter.pk || (filter.pk === 'TANPA'
      ? !r.pk_id : String(r.pk_id || '') === String(filter.pk)))
    && (!filter.tahun || tahunRegistrasiV439(r) === String(filter.tahun))
    && (!filter.penjamin || r.penjamin_status === filter.penjamin)
    && (!filter.layanan || r.layanan_jenis === filter.layanan));
}
function opsiFilterRegistrasiV439(rows) {
  const pk = new Map(), tahun = new Set(), layanan = new Map();
  const counts = {}, status = {};
  // v4.44 — kartu statistik Registrasi mengikuti isi
  // registrasi cakupan: kategori, penjamin, belum PK
  // dihitung dari baris dasar yang sama dengan tabel.
  const kategori = { Dewasa: 0, Anak: 0, TANPA: 0 };
  const penjamin = { ADA: 0, BELUM: 0, DILEWATI: 0 };
  let belumPk = 0;
  STATUS_REGISTRASI_V439.forEach(([k]) => { status[k] = 0; });
  (rows || []).forEach(r => {
    if (r.klien_kategori === 'Dewasa' || r.klien_kategori === 'Anak') kategori[r.klien_kategori]++;
    else kategori.TANPA++;
    const ps = r.penjamin_status || (r.penjamin_nama ? 'ADA' : (r.penjamin_dilewati ? 'DILEWATI' : 'BELUM'));
    if (penjamin[ps] != null) penjamin[ps]++;
    if (!r.pk_id && statusRegistrasiV439(r) === 'BERJALAN') belumPk++;
    // v4.42 — VERIFIKASI_DOKUMEN lama satu kartu Diterima,
    // sama pemetaan tahap turunan/filter.
    const tahap = r.tahap === 'VERIFIKASI_DOKUMEN' ? 'DITERIMA' : r.tahap;
    counts[tahap] = (counts[tahap] || 0) + 1;
    status[statusRegistrasiV439(r)]++;
    if (r.pk_id) pk.set(String(r.pk_id), r.pk_nama || ('PK #' + r.pk_id));
    const th = tahunRegistrasiV439(r);
    if (th) tahun.add(th);
    const j = r.layanan_jenis || 'Belum assign';
    layanan.set(j, (layanan.get(j) || 0) + 1);
  });
  return {
    counts, status, kategori, penjamin, belum_pk: belumPk,
    total: (rows || []).length,
    aktif: status.BERJALAN || 0,
    pk: [...pk.entries()].map(([id, nama]) => ({ id, nama }))
      .sort((a, b) => a.nama.localeCompare(b.nama)),
    tahun: [...tahun].sort().reverse(),
    layanan: [...layanan.entries()].map(([nama, jumlah]) => ({ nama, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama)),
  };
}
function paginasiRegistrasiV439(rows, page, limit) {
  const total = (rows || []).length;
  const per = [10, 20, 50, 100].includes(Number(limit)) ? Number(limit) : 20;
  const totalPages = Math.max(1, Math.ceil(total / per));
  const hal = Math.min(totalPages, Math.max(1, parseInt(page, 10) || 1));
  const offset = (hal - 1) * per;
  return { rows: (rows || []).slice(offset, offset + per), total,
    page: hal, limit: per, totalPages, offset };
}
module.exports = { STATUS_REGISTRASI_V439, statusRegistrasiV439,
  tahunRegistrasiV439, saringRegistrasiV439, opsiFilterRegistrasiV439,
  paginasiRegistrasiV439 };
