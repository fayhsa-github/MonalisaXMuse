'use strict';
// v4.65 — Paginasi server + payload ringkas daftar Klien,
// Litmas, Tugas, Alur (Fayhsa 29 Des 2026 23:50 WIB,
// perbaikan load urutan 1). Daftar hanya field yang dipakai
// tabel + aksi baris; rincian penuh dimuat saat detail dibuka
// (/api/klien/:id, /api/litmas/:id, /api/tugas/:id,
// /api/alur/:id). Tanpa ?ringkas=1 perilaku lama utuh
// (picker/mobile/pemanggil lama tidak berubah).

const FIELD_RINGKAS = {
  klien: ['id', 'nama', 'no_registrasi', 'no_register_lama',
    'no_registrasi_tampil', 'kategori', 'jenis_program',
    'pk_id', 'pk_nama', 'no_hp', 'foto_url', 'asesmen_risiko',
    'residivis_data', 'residivis_ganda', 'keaktifan',
    'keaktifan_label', 'layanan_daftar', // v4.90
    'arsip_berakhir', 'bebas_murni',
    'kedudukan_aktif', 'tgl_daftar', 'created_at', 'status',
    'kecamatan_id', 'tindak_nama', 'is_contoh'],
  litmas: ['id', 'klien_id', 'klien_nama', 'klien_kategori',
    'klien_no_registrasi', 'klien_no_register_lama',
    'no_registrasi', 'no_register_lama', 'no_permintaan',
    'no_registrasi_litmas', 'jenis_litmas', 'pemohon',
    'no_surat_permintaan', 'tgl_permintaan', 'no_surat_masuk',
    'no_surat_pelimpahan', 'tgl_surat_pelimpahan', 'tgl_diterima',
    'bapas_asal', 'bapas_tujuan', 'deadline', 'sisa_hari_kerja',
    'kelengkapan', 'pk_id', 'pk_nama', 'status',
    'status_tampilan', 'progres_litmas_label', 'dianggap_selesai',
    'anev_status', 'anev_dianggap_lulus', 'rekomendasi',
    'tahun_noreg_litmas', 'terkirim_srikandi'],
  tugas: ['id', 'klien_id', 'klien_nama', 'klien_no_registrasi',
    'klien_no_register_lama', 'no_registrasi', 'no_register_lama',
    'pk_id', 'pk_nama', 'jenis_tugas', 'deskripsi', 'catatan_pk',
    'status', 'status_tersimpan', 'status_turunan',
    'selesai_otomatis', // v4.68 penutup alur + langkah berikutnya
    'status_tampilan', 'progres_litmas_label', 'deadline',
    'jadwal_layanan', 'litmas_id', 'litmas_episode_id',
    'kedudukan_id', 'registrasi_id', 'alur_id',
    'litmas_no_permintaan', 'litmas_no_registrasi',
    'litmas_no_tampil', 'litmas_status', 'sifat_tugas',
    'sifat_label', 'kelompok_tugas', 'wajib_lapor_jatuh_tempo',
    'checkpoint_terakhir', 'pengingat_terakhir', 'fonnte_aktif',
    'pelaksanaan', 'sprint', 'sprint_rencana', 'tgl_selesai',
    'rencana_tanggal_pelaksanaan', 'created_at'],
  alur: ['id', 'klien_id', 'klien_nama', 'no_registrasi',
    'no_register_lama', 'kategori', 'jenis_usulan', 'tahap',
    'tahap_monitoring', 'tahap_monitoring_label', 'status',
    'status_turunan', 'tahap_label', 'status_tersimpan',
    'pk_id', 'pk_nama', 'litmas_id',
    'litmas_no', 'litmas_deadline', 'progres_litmas_label',
    'surat_tugas', 'sprint', 'kedudukan_id', 'registrasi_id',
    'created_at', 'updated_at'],
};

// Subset pelaksanaan untuk label + aksi baris Tugas Saya;
// checklist rinci tetap di detail tugas.
const FIELD_PELAKSANAAN = ['alur_baru', 'tahap', 'label',
  'aksi_berikutnya', 'foto', 'surat_srikandi_lengkap',
  'laporan_draft', 'versi_draft', 'rencana_tanggal_pelaksanaan',
  'limpah', 'pengiriman_srikandi'];
// v5.07 — semua field yang dipakai modal Kirim Srikandi
// Tugas Saya ikut payload ringkas; sebelumnya sidang_id
// terpotong sehingga upload PDF bertandatangan memanggil
// /api/sidang/undefined/... dan ditolak "Sidang tidak
// ditemukan" (Fayhsa 31 Des 2026 15:06 WIB).
const FIELD_PENGIRIMAN = ['sidang_id', 'sidang_klien_id',
  'no_sidang', 'tanggal_sidang', 'keputusan',
  'catatan_keputusan', 'tanggal_keputusan', 'diputuskan',
  'sidang_selesai', 'finalisasi_id', 'status', 'status_surat',
  'tgl_kirim_srikandi', 'nomor_surat_keluar',
  'tanggal_nomor_surat_keluar', 'status_nomor_surat_keluar',
  'perihal', 'dokumen_id', 'tgl_upload_final', 'terkirim',
  'boleh_kirim', 'boleh_selesai', 'laporan_terupload'];
const FIELD_SPRINT = ['id', 'nomor', 'status', 'url'];
const FIELD_SPRINT_RENCANA = ['keperluan_sprint', 'sprint_terbit',
  'tugas_id', 'litmas_id'];

function ambil(obj, field) {
  if (!obj || typeof obj !== 'object') return obj ?? null;
  const out = {};
  for (const f of field) if (obj[f] !== undefined) out[f] = obj[f];
  return out;
}

function ringkasBaris(jenis, row) {
  if (!row || typeof row !== 'object') return row;
  const out = ambil(row, FIELD_RINGKAS[jenis] || Object.keys(row));
  if (jenis === 'tugas') {
    if (row.pelaksanaan) {
      out.pelaksanaan = ambil(row.pelaksanaan, FIELD_PELAKSANAAN);
      if (row.pelaksanaan.pengiriman_srikandi) {
        out.pelaksanaan.pengiriman_srikandi = ambil(
          row.pelaksanaan.pengiriman_srikandi, FIELD_PENGIRIMAN);
      }
      // laporan_draft di daftar cukup penanda ada/tidak.
      if (out.pelaksanaan.laporan_draft
          && typeof out.pelaksanaan.laporan_draft === 'object') {
        out.pelaksanaan.laporan_draft = { ada: 1 };
      }
    }
    if (row.sprint) out.sprint = ambil(row.sprint, FIELD_SPRINT);
    if (row.sprint_rencana) {
      out.sprint_rencana = ambil(row.sprint_rencana,
        FIELD_SPRINT_RENCANA);
    }
    if (out.deskripsi && String(out.deskripsi).length > 240) {
      out.deskripsi = String(out.deskripsi).slice(0, 240) + '…';
    }
  }
  if (jenis === 'litmas' && out.rekomendasi
      && String(out.rekomendasi).length > 240) {
    out.rekomendasi = String(out.rekomendasi).slice(0, 240) + '…';
  }
  return out;
}

function ringkasRows(jenis, rows) {
  return (rows || []).map(r => ringkasBaris(jenis, r));
}

function apakahRingkas(query) {
  const v = query && query.ringkas;
  return v === '1' || v === 'true' || v === true;
}

// Paginasi mode ringkas: selalu berpaginasi walau page/limit
// tidak dikirim (bawaan halaman 1, limit per daftar).
function parsePaginasi(query, limitBawaan = 20) {
  const page = Math.max(1, parseInt(query && query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1,
    parseInt(query && query.limit, 10) || limitBawaan));
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { FIELD_RINGKAS, ringkasBaris, ringkasRows,
  apakahRingkas, parsePaginasi };
