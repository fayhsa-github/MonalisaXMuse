'use strict';
// v4.51 — sinkron Alur Kasus satu sumber episode.
// Screenshot Fayhsa 29 Des 2026 22:02 WIB: Registrasi
// selesai tetapi tahap Usulan Masuk, PK kosong,
// checkpoint hanya 3, surat terbaca non-Litmas, timeline
// mentah PERMINTAAN_LITMAS. Helper murni ini dipakai
// server untuk klasifikasi layanan, tahap dari fakta
// checkpoint, dan label timeline manusiawi.

function layananDariJenisV451(jenisUsulan, jenisMasuk) {
  const s = String(jenisUsulan || jenisMasuk || '').toUpperCase();
  if (/LITMAS|PERMINTAAN_LITMAS|\bPB\b|\bCB\b|\bCMB\b|ASIMILASI|DIVERSI/.test(s)
      && !/PEMBIMBINGAN/.test(s)) return 'LITMAS';
  if (/PENDAMPINGAN/.test(s)) return 'PENDAMPINGAN';
  if (/PENGAWASAN/.test(s)) return 'PENGAWASAN';
  if (/KERJA_SOSIAL|KERJA SOSIAL/.test(s)) return 'KERJA_SOSIAL';
  if (/AFTER_CARE|AFTER CARE/.test(s)) return 'AFTER_CARE';
  if (/LATIHAN_KERJA|LATIHAN KERJA/.test(s)) return 'LATIHAN_KERJA';
  if (/PEMBIMBINGAN|SK_PB|PENYERAHAN_PUTUSAN/.test(s)) return 'PEMBIMBINGAN';
  return null;
}

// Tahap Monitoring dari checkpoint yang benar-benar
// tercapai. null = tidak menaikkan tahap existing.
function tahapDariCheckpointV451(checkpoint) {
  const sudah = new Set((checkpoint || [])
    .filter(c => c && c.sudah).map(c => c.kode));
  if (sudah.has('srikandi')) return 'SELESAI';
  if (sudah.has('tpp')) return 'FINALISASI';
  if (sudah.has('layak')) return 'ANTRIAN_TPP';
  if (sudah.has('anev')) return 'ANEV';
  if (sudah.has('draft')) return 'LITMAS_SELESAI';
  if (sudah.has('bukti') || sudah.has('assign_penunjukan'))
    return 'PELAKSANAAN';
  if (sudah.has('registrasi')) return 'REGISTRASI';
  return null;
}

const URUT_TAHAP_V451 = ['USULAN_MASUK', 'REGISTRASI',
  'PELAKSANAAN', 'LITMAS_SELESAI', 'ANEV', 'ANTRIAN_TPP',
  'SIDANG_TPP', 'FINALISASI', 'SELESAI'];

// Tahap tampil tidak pernah mundur dari fakta checkpoint:
// registrasi selesai tidak boleh tetap Usulan Masuk.
function tahapSinkronV451(tahapMonitoring, checkpoint) {
  const dariCp = tahapDariCheckpointV451(checkpoint);
  if (!dariCp) return tahapMonitoring || null;
  if (!tahapMonitoring) return dariCp;
  return URUT_TAHAP_V451.indexOf(dariCp)
      > URUT_TAHAP_V451.indexOf(tahapMonitoring)
    ? dariCp : tahapMonitoring;
}

const LABEL_EVENT_V451 = {
  PERMINTAAN_LITMAS: 'Permintaan Litmas',
  PERMINTAAN_PENDAMPINGAN: 'Permintaan Pendampingan',
  PENYERAHAN_PUTUSAN: 'Penyerahan Putusan',
  SK_PB: 'SK Pembebasan Bersyarat',
  PELIMPAHAN: 'Pelimpahan',
  POS_BAPAS: 'Pos Bapas',
  USULAN_MASUK: 'Usulan Masuk',
  REGISTRASI: 'Registrasi',
  PENJAMIN: 'Penjamin',
  LAYANAN: 'Assign Layanan',
  SURAT_TUGAS: 'Surat Tugas',
  SURAT_PERINTAH: 'Surat Perintah',
  PELAKSANAAN: 'Pelaksanaan PK',
  LITMAS_SELESAI: 'Litmas Selesai Draft',
  ANEV: 'Anev',
  ANTRIAN_TPP: 'Antrean Sidang TPP',
  SIDANG_TPP: 'Sidang TPP',
  FINALISASI: 'Pengiriman Srikandi',
  SELESAI: 'Alur Selesai',
};

// Judul timeline tidak menampilkan kode mentah
// ber-underscore; kode dikenal diterjemahkan, sisanya
// dirapikan jadi kata biasa.
function judulTimelineV451(judul, jenis) {
  let s = String(judul || '').trim();
  for (const [kode, label] of Object.entries(LABEL_EVENT_V451))
    s = s.split(kode).join(label);
  if (!s && jenis) s = LABEL_EVENT_V451[jenis] || String(jenis);
  return s.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

module.exports = { layananDariJenisV451,
  tahapDariCheckpointV451, tahapSinkronV451,
  judulTimelineV451, LABEL_EVENT_V451 };
